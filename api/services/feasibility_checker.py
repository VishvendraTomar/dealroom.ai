"""
feasibility_checker.py
======================
Budget & Timeline Guardrails — Feasibility Gateway.

Runs AFTER Feature Enrichment and BEFORE the Estimator in the orchestrator pipeline.
Pure calculation (no LLM calls). Detects missing constraints, compares stated
budget/timeline against the Minimum Viable Project (MVP) floor, and generates
ask-back questions or infeasibility alerts.

Reuses existing functions from:
- calculation_engine.py: calculate_module_cost, calculate_timeline, determine_team_size
- estimation_validator.py: validate_feature_hours
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Literal

from services.calculation_engine import (
    calculate_module_cost,
    calculate_timeline,
    determine_team_size,
)
from services.estimation_validator import validate_feature_hours

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────
#  Data classes
# ──────────────────────────────────────────────

@dataclass
class BudgetConstraint:
    detection_type: Literal["explicit", "indirect", "missing"]
    amount_low: float | None = None
    amount_high: float | None = None
    indicators: list[str] = field(default_factory=list)
    confidence: float = 0.0


@dataclass
class TimelineConstraint:
    detection_type: Literal["explicit", "indirect", "missing"]
    weeks_low: float | None = None
    weeks_high: float | None = None
    indicators: list[str] = field(default_factory=list)
    confidence: float = 0.0


@dataclass
class MVPFloor:
    must_have_hours: float
    must_have_cost: float
    must_have_weeks: float
    team_size: str
    module_count: int
    feature_count: int
    cost_breakdown: dict = field(default_factory=dict)


@dataclass
class FeasibilityResult:
    budget_feasible: bool | None  # None = no budget constraint
    timeline_feasible: bool | None  # None = no timeline constraint
    budget_status: str = "unknown"  # feasible / tight / very_tight / infeasible
    timeline_status: str = "unknown"
    mvp_floor: MVPFloor = field(default_factory=lambda: MVPFloor(0, 0, 0, "small", 0, 0))
    budget_constraint: BudgetConstraint = field(
        default_factory=lambda: BudgetConstraint("missing")
    )
    timeline_constraint: TimelineConstraint = field(
        default_factory=lambda: TimelineConstraint("missing")
    )
    budget_gap: float | None = None  # positive = headroom, negative = shortfall
    timeline_gap: float | None = None
    missing_constraints: list[str] = field(default_factory=list)
    recommendations: list[str] = field(default_factory=list)


# ──────────────────────────────────────────────
#  Signal Parsing
# ──────────────────────────────────────────────

# Maps analyst "estimated_range" labels to rough USD ranges
_BUDGET_RANGE_MAP = {
    "low": (10_000, 30_000),
    "mid-range": (30_000, 80_000),
    "high": (80_000, 200_000),
}

# Maps analyst "urgency" labels to rough week ranges
_URGENCY_WEEK_MAP = {
    "high": (6, 12),
    "medium": (12, 20),
    "low": (20, 40),
}


def parse_budget_signals(analyst_result: dict) -> BudgetConstraint:
    """Extract structured budget constraint from analyst output."""
    signals = analyst_result.get("budget_signals", {})

    if not signals or not isinstance(signals, dict):
        return BudgetConstraint(detection_type="missing")

    detected = signals.get("detected", False)

    # New-format field: detection_type (explicit/indirect/missing)
    detection_type = signals.get("detection_type", "")

    # If the new format has detection_type, use it directly
    if detection_type in ("explicit", "indirect", "missing"):
        if detection_type == "explicit":
            return BudgetConstraint(
                detection_type="explicit",
                amount_low=_safe_float(signals.get("amount_low")),
                amount_high=_safe_float(signals.get("amount_high")),
                indicators=signals.get("indicators", []),
                confidence=0.9,
            )
        elif detection_type == "indirect":
            est_range = signals.get("estimated_range", "mid-range")
            low, high = _BUDGET_RANGE_MAP.get(est_range, (30_000, 80_000))
            return BudgetConstraint(
                detection_type="indirect",
                amount_low=low,
                amount_high=high,
                indicators=signals.get("indicators", []),
                confidence=0.4,
            )
        else:
            return BudgetConstraint(detection_type="missing")

    # Legacy format: just "detected" boolean + "estimated_range"
    if not detected:
        return BudgetConstraint(detection_type="missing")

    # detected=True but no explicit amount → treat as indirect
    est_range = signals.get("estimated_range", "mid-range")
    low, high = _BUDGET_RANGE_MAP.get(est_range, (30_000, 80_000))
    return BudgetConstraint(
        detection_type="indirect",
        amount_low=low,
        amount_high=high,
        indicators=signals.get("indicators", []),
        confidence=0.4,
    )


def parse_timeline_signals(analyst_result: dict) -> TimelineConstraint:
    """Extract structured timeline constraint from analyst output."""
    signals = analyst_result.get("timeline_signals", {})

    if not signals or not isinstance(signals, dict):
        return TimelineConstraint(detection_type="missing")

    detected = signals.get("detected", False)
    detection_type = signals.get("detection_type", "")

    if detection_type in ("explicit", "indirect", "missing"):
        if detection_type == "explicit":
            return TimelineConstraint(
                detection_type="explicit",
                weeks_low=_safe_float(signals.get("weeks_low")),
                weeks_high=_safe_float(signals.get("weeks_high")),
                indicators=signals.get("indicators", []),
                confidence=0.9,
            )
        elif detection_type == "indirect":
            urgency = signals.get("urgency", "medium")
            low, high = _URGENCY_WEEK_MAP.get(urgency, (12, 20))
            return TimelineConstraint(
                detection_type="indirect",
                weeks_low=low,
                weeks_high=high,
                indicators=signals.get("indicators", []),
                confidence=0.4,
            )
        else:
            return TimelineConstraint(detection_type="missing")

    # Legacy format
    if not detected:
        return TimelineConstraint(detection_type="missing")

    urgency = signals.get("urgency", "medium")
    low, high = _URGENCY_WEEK_MAP.get(urgency, (12, 20))
    return TimelineConstraint(
        detection_type="indirect",
        weeks_low=low,
        weeks_high=high,
        indicators=signals.get("indicators", []),
        confidence=0.4,
    )


# ──────────────────────────────────────────────
#  MVP Floor Calculation
# ──────────────────────────────────────────────

def calculate_mvp_floor(enriched_modules: list[dict]) -> MVPFloor:
    """Calculate the absolute Minimum Viable Project cost and timeline.

    Uses only must_have features at aggressive (min) hour estimates.
    This is the floor — nothing can be cheaper or faster.
    """
    total_dev_hours = 0.0
    total_features = 0
    modules_with_must_haves = 0

    for module in enriched_modules:
        module_has_must_have = False
        for feature in module.get("features", []):
            priority = feature.get("priority", "should_have")
            if priority != "must_have":
                continue

            # Use aggressive (min) hours
            validated = validate_feature_hours(feature, "aggressive")
            total_dev_hours += validated["total_hours"]
            total_features += 1
            module_has_must_have = True

        if module_has_must_have:
            modules_with_must_haves += 1

    if total_dev_hours == 0:
        return MVPFloor(
            must_have_hours=0,
            must_have_cost=0,
            must_have_weeks=2.0,  # minimum enforced by calculate_timeline
            team_size="small",
            module_count=0,
            feature_count=0,
        )

    # Determine team and calculate cost
    team_size = determine_team_size(total_dev_hours)
    cost_result = calculate_module_cost(total_dev_hours, team_size, "aggressive")
    timeline = calculate_timeline(cost_result["total_hours"], team_size)

    return MVPFloor(
        must_have_hours=round(total_dev_hours, 1),
        must_have_cost=round(cost_result["cost"], 2),
        must_have_weeks=timeline["weeks"],
        team_size=team_size,
        module_count=modules_with_must_haves,
        feature_count=total_features,
        cost_breakdown=cost_result.get("cost_breakdown", {}),
    )


# ──────────────────────────────────────────────
#  Feasibility Comparison
# ──────────────────────────────────────────────

def _check_budget(client_budget_high: float, mvp_cost: float) -> tuple[str, bool]:
    """Compare client budget against MVP floor cost.

    Returns (status, feasible).
    """
    if mvp_cost <= 0:
        return "feasible", True

    ratio = client_budget_high / mvp_cost

    if ratio >= 1.2:
        return "feasible", True
    elif ratio >= 0.8:
        return "tight", True
    elif ratio >= 0.6:
        return "very_tight", False
    else:
        return "infeasible", False


def _check_timeline(client_weeks_high: float, mvp_weeks: float) -> tuple[str, bool]:
    """Compare client timeline against MVP floor timeline.

    Returns (status, feasible).
    """
    if mvp_weeks <= 0:
        return "feasible", True

    ratio = client_weeks_high / mvp_weeks

    if ratio >= 1.0:
        return "feasible", True
    elif ratio >= 0.7:
        return "tight", True
    elif ratio >= 0.5:
        return "very_tight", False
    else:
        return "infeasible", False


# ──────────────────────────────────────────────
#  Main Entry Point
# ──────────────────────────────────────────────

def check_feasibility(
    enriched_modules: list[dict],
    analyst_result: dict,
) -> FeasibilityResult:
    """Run the full feasibility check.

    1. Parse budget/timeline signals from analyst output
    2. Calculate MVP floor from enriched modules
    3. Compare constraints against floor
    4. Return result with missing info, feasibility flags, and recommendations
    """
    budget = parse_budget_signals(analyst_result)
    timeline = parse_timeline_signals(analyst_result)
    mvp = calculate_mvp_floor(enriched_modules)

    result = FeasibilityResult(
        budget_feasible=None,
        timeline_feasible=None,
        mvp_floor=mvp,
        budget_constraint=budget,
        timeline_constraint=timeline,
    )

    # Identify missing constraints
    if budget.detection_type == "missing":
        result.missing_constraints.append("budget")
    if timeline.detection_type == "missing":
        result.missing_constraints.append("timeline")

    # Check budget feasibility (use high end of range for comparison)
    if budget.amount_high is not None and mvp.must_have_cost > 0:
        status, feasible = _check_budget(budget.amount_high, mvp.must_have_cost)
        result.budget_feasible = feasible
        result.budget_status = status
        result.budget_gap = budget.amount_high - mvp.must_have_cost

        if status == "tight":
            result.recommendations.append(
                f"Budget is tight — ${budget.amount_high:,.0f} vs MVP minimum "
                f"${mvp.must_have_cost:,.0f}. Only must-have features are "
                f"feasible with minimal contingency."
            )
        elif status == "very_tight":
            result.recommendations.append(
                f"Budget of ${budget.amount_high:,.0f} is below the MVP minimum "
                f"of ${mvp.must_have_cost:,.0f}. Some must-have features would "
                f"need to be cut. High risk."
            )
        elif status == "infeasible":
            ratio_pct = (budget.amount_high / mvp.must_have_cost * 100) if mvp.must_have_cost > 0 else 0
            result.recommendations.append(
                f"Budget of ${budget.amount_high:,.0f} covers only "
                f"{ratio_pct:.0f}% of the MVP minimum (${mvp.must_have_cost:,.0f}). "
                f"Recommend increasing budget to at least ${mvp.must_have_cost:,.0f} "
                f"or dramatically reducing scope."
            )

    # Check timeline feasibility
    if timeline.weeks_high is not None and mvp.must_have_weeks > 0:
        status, feasible = _check_timeline(timeline.weeks_high, mvp.must_have_weeks)
        result.timeline_feasible = feasible
        result.timeline_status = status
        result.timeline_gap = timeline.weeks_high - mvp.must_have_weeks

        if status == "tight":
            result.recommendations.append(
                f"Timeline of {timeline.weeks_high:.0f} weeks is tight vs MVP "
                f"minimum of {mvp.must_have_weeks:.1f} weeks. A larger team "
                f"could help but adds coordination overhead and cost."
            )
        elif status == "very_tight":
            result.recommendations.append(
                f"Timeline of {timeline.weeks_high:.0f} weeks is very aggressive "
                f"vs MVP minimum of {mvp.must_have_weeks:.1f} weeks. Would require "
                f"a significantly larger team (+30-50% cost) with integration risk."
            )
        elif status == "infeasible":
            result.recommendations.append(
                f"Timeline of {timeline.weeks_high:.0f} weeks is not feasible. "
                f"MVP minimum is {mvp.must_have_weeks:.1f} weeks with only "
                f"{mvp.feature_count} must-have features. Software development has "
                f"sequential dependencies that cannot be fully parallelized. "
                f"Recommend extending to at least {mvp.must_have_weeks:.0f} weeks."
            )

    logger.info(
        "Feasibility check: budget=%s (gap=%s), timeline=%s (gap=%s), mvp=$%s/%sw",
        result.budget_status,
        result.budget_gap,
        result.timeline_status,
        result.timeline_gap,
        mvp.must_have_cost,
        mvp.must_have_weeks,
    )

    return result


# ──────────────────────────────────────────────
#  Helpers
# ──────────────────────────────────────────────

def _safe_float(value) -> float | None:
    """Safely convert a value to float, returning None on failure."""
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None
