"""Calculation Engine — all math, zero LLM involvement.

This is Layer 3 of the knowledge architecture.
Handles: hours → cost → timeline → win probability.
The LLM NEVER sees a dollar sign.
"""

from __future__ import annotations

from services.knowledge_loader import (
    find_module_by_name,
    get_cascade_impact,
    get_dependency_map,
    get_feature_impact,
    get_feature_library,
    get_pricing,
    get_team_composition,
)


# ──────────────────────────────────────────────
#  Feature & Module Hour Calculation
# ──────────────────────────────────────────────

def _fuzzy_feature_match(query: str, library_name: str) -> bool:
    """Check if feature names are similar enough to match via keyword overlap."""
    stop = {"and", "the", "a", "an", "with", "for", "in", "on", "&", "/", "+", "-", "based"}
    q_words = {w for w in query.lower().replace("/", " ").replace("&", " ").split() if w not in stop and len(w) > 2}
    l_words = {w for w in library_name.lower().replace("/", " ").replace("&", " ").split() if w not in stop and len(w) > 2}

    if not q_words or not l_words:
        return False

    overlap = q_words & l_words
    min_len = min(len(q_words), len(l_words))
    return len(overlap) / min_len >= 0.5 if min_len > 0 else False


def calculate_feature_hours(module_name: str, feature_name: str, strategy: str) -> dict | None:
    """Pull hours from feature_library based on strategy.

    Strategy mapping:
        conservative = max hours (safe estimates, proven patterns)
        balanced     = avg hours (optimal middle ground)
        aggressive   = min hours (lean, experienced team, parallel work)

    Uses three-tier matching: exact → fuzzy keyword → None.
    Returns: {"fe_hours": float, "be_hours": float, "integration_hours": float, "total": float}
    """
    module = find_module_by_name(module_name)
    if not module:
        return None

    key = _strategy_to_key(strategy)
    feature_lower = feature_name.lower().strip()

    # Tier 1: exact match
    for feature in module.get("common_features", []):
        if feature["feature"].lower() == feature_lower:
            fe = feature["fe_hours"][key]
            be = feature["be_hours"][key]
            integ = feature["integration_hours"][key]
            return {
                "fe_hours": fe,
                "be_hours": be,
                "integration_hours": integ,
                "total": fe + be + integ,
                "complexity": feature.get("complexity", "medium"),
            }

    # Tier 2: fuzzy keyword overlap
    for feature in module.get("common_features", []):
        if _fuzzy_feature_match(feature_lower, feature["feature"].lower()):
            fe = feature["fe_hours"][key]
            be = feature["be_hours"][key]
            integ = feature["integration_hours"][key]
            return {
                "fe_hours": fe,
                "be_hours": be,
                "integration_hours": integ,
                "total": fe + be + integ,
                "complexity": feature.get("complexity", "medium"),
            }

    return None


def calculate_module_hours(module_name: str, strategy: str, features: list[str] | None = None) -> dict | None:
    """Calculate total hours for a module.

    If features is None, uses all common_features from the library.
    If specific features are provided but NONE match, falls back to all common_features.
    """
    module = find_module_by_name(module_name)
    if not module:
        return None

    key = _strategy_to_key(strategy)
    total_fe = 0.0
    total_be = 0.0
    total_integ = 0.0
    feature_breakdown = []

    # Build fuzzy match set for provided feature names
    features_lower = {f.lower() for f in features} if features else set()

    for feature in module.get("common_features", []):
        lib_name = feature["feature"].lower()
        # If specific features requested, check exact or fuzzy match
        if features:
            exact_match = lib_name in features_lower
            fuzzy_match = any(_fuzzy_feature_match(f, lib_name) for f in features_lower) if not exact_match else False
            if not exact_match and not fuzzy_match:
                continue

        fe = feature["fe_hours"][key]
        be = feature["be_hours"][key]
        integ = feature["integration_hours"][key]
        total_fe += fe
        total_be += be
        total_integ += integ

        feature_breakdown.append({
            "feature": feature["feature"],
            "fe_hours": fe,
            "be_hours": be,
            "integration_hours": integ,
            "total": fe + be + integ,
            "complexity": feature.get("complexity", "medium"),
            "priority": feature.get("default_priority", "should_have"),
        })

    # Fallback: if specific features were requested but none matched, use ALL common_features
    if features and not feature_breakdown:
        for feature in module.get("common_features", []):
            fe = feature["fe_hours"][key]
            be = feature["be_hours"][key]
            integ = feature["integration_hours"][key]
            total_fe += fe
            total_be += be
            total_integ += integ
            feature_breakdown.append({
                "feature": feature["feature"],
                "fe_hours": fe,
                "be_hours": be,
                "integration_hours": integ,
                "total": fe + be + integ,
                "complexity": feature.get("complexity", "medium"),
                "priority": feature.get("default_priority", "should_have"),
            })

    dev_hours = total_fe + total_be + total_integ

    return {
        "module": module["name"],
        "strategy": strategy,
        "fe_hours": total_fe,
        "be_hours": total_be,
        "integration_hours": total_integ,
        "dev_hours": dev_hours,
        "features": feature_breakdown,
        "confidence_weight": module.get("confidence_weight", 0.5),
    }


def _strategy_to_key(strategy: str) -> str:
    """Map strategy name to min/avg/max key."""
    s = strategy.lower().strip()
    if s in ("conservative", "max"):
        return "max"
    elif s in ("aggressive", "min"):
        return "min"
    return "avg"


# ──────────────────────────────────────────────
#  Cost Calculation (Role-Based Timeline Model)
# ──────────────────────────────────────────────

def calculate_module_cost(dev_hours: float, team_size: str = "medium", strategy: str = "balanced") -> dict:
    """Calculate cost using role-based timeline model.

    The company's actual formula:
        1. timeline_days = dev_hours / team_dev_hours_per_day
        2. dev_cost = dev_hours * $20/hr
        3. QA = timeline_days * hours_per_day(strategy) * $20/hr
        4. BA = timeline_days * 4h/day * $18/hr
        5. TL = timeline_days * 4h/day * $40/hr
        6. Deployment = 80h * $20 (fixed)
        7. Documentation = 40h * $20 (fixed)
        8. UAT = 50% dev team * 10 days * 8h * $20
        9. DevOps = $80 fixed (web)
        10. Buffer = 10% of subtotal

    Example: 1000 dev hours, medium team (48h/day -> ~21 days), balanced:
        Dev=$20,000 + QA=$1,680 + BA=$1,512 + TL=$3,360 + Deploy=$1,600
        + Docs=$800 + UAT=$4,800 + DevOps=$80 + Buffer=$3,383 = $37,215
    """
    pricing = get_pricing()
    rates = pricing["hourly_rates"]
    support = pricing["support_roles"]
    fixed = pricing["fixed_efforts"]
    teams = get_team_composition()
    team = teams["standard_teams"].get(team_size, teams["standard_teams"]["medium"])

    # Timeline
    dev_hours_per_day = team.get("dev_hours_per_day", 48)
    timeline_days = dev_hours / dev_hours_per_day if dev_hours_per_day > 0 else 0

    # Dev cost ($20/hr for both FE and BE)
    dev_cost = dev_hours * rates["backend"]

    # QA: strategy-dependent hours_per_day (conservative=4, balanced=4, aggressive=8)
    qa_hpd_config = support["qa"]["hours_per_day"]
    qa_hpd = qa_hpd_config.get(strategy, 4) if isinstance(qa_hpd_config, dict) else qa_hpd_config
    qa_hours = timeline_days * qa_hpd
    qa_cost = qa_hours * rates[support["qa"]["rate_key"]]

    # BA: 4h/day at $18/hr
    ba_hpd = support["ba"]["hours_per_day"]
    ba_hours = timeline_days * ba_hpd
    ba_cost = ba_hours * rates[support["ba"]["rate_key"]]

    # TL: 4h/day at $40/hr
    tl_hpd = support["tech_lead"]["hours_per_day"]
    tl_hours = timeline_days * tl_hpd
    tl_cost = tl_hours * rates[support["tech_lead"]["rate_key"]]

    # Fixed: deployment (80h), documentation (40h)
    deployment_hours = fixed["deployment_hours"]
    deployment_cost = deployment_hours * rates["backend"]
    doc_hours = fixed["documentation_hours"]
    doc_cost = doc_hours * rates["backend"]

    # UAT: 50% of dev team for 10 days at 8h/day
    dev_roles = [r for r in team["roles"] if r["role"].startswith(("FE_", "BE_"))]
    dev_team_count = sum(r.get("count", 1) for r in dev_roles)
    uat_team = max(dev_team_count // 2, 1) + 1
    uat_days = fixed["uat_duration_days"]
    uat_hours = uat_team * uat_days * 8
    uat_cost = uat_hours * rates["backend"]

    # DevOps: fixed dollar amount
    devops_cost = pricing.get("devops_fixed_cost", {}).get("web", 80)

    # Buffer: 10% of subtotal
    subtotal = dev_cost + qa_cost + ba_cost + tl_cost + deployment_cost + doc_cost + uat_cost
    buffer_pct = pricing["overhead_percentages"]["buffer"]
    buffer_cost = subtotal * buffer_pct

    total_cost = subtotal + buffer_cost + devops_cost
    total_hours = dev_hours + qa_hours + ba_hours + tl_hours + deployment_hours + doc_hours + uat_hours

    return {
        "dev_hours": round(dev_hours, 1),
        "total_hours": round(total_hours, 1),
        "cost": round(total_cost, 2),
        "timeline_days": round(timeline_days, 1),
        "team_size": team_size,
        "cost_breakdown": {
            "development": round(dev_cost, 2),
            "qa": round(qa_cost, 2),
            "ba": round(ba_cost, 2),
            "tech_lead": round(tl_cost, 2),
            "deployment": round(deployment_cost, 2),
            "documentation": round(doc_cost, 2),
            "uat": round(uat_cost, 2),
            "devops": devops_cost,
            "buffer": round(buffer_cost, 2),
        },
    }


def determine_team_size(total_dev_hours: float) -> str:
    """Determine appropriate team size based on total dev hours."""
    teams = get_team_composition()
    for size_name, team in teams["standard_teams"].items():
        low, high = team["suitable_for_hours"]
        if low <= total_dev_hours < high:
            return size_name
    return "large"


# ──────────────────────────────────────────────
#  Total Project Calculation
# ──────────────────────────────────────────────

def calculate_total_project(
    modules: list[dict],
    strategy: str,
    team_size: str | None = None,
) -> dict:
    """Calculate total project cost, timeline, and team from module list.

    Args:
        modules: list of {"name": str, "features": list[str]|None} — features=None means all
        strategy: "conservative"|"balanced"|"aggressive"

    Returns full project breakdown.
    """
    all_module_results = []
    total_dev_hours = 0.0
    total_fe = 0.0
    total_be = 0.0
    total_integ = 0.0

    for mod in modules:
        mod_name = mod.get("name", "")
        mod_features = mod.get("features")
        result = calculate_module_hours(mod_name, strategy, mod_features)
        if result:
            all_module_results.append(result)
            total_dev_hours += result["dev_hours"]
            total_fe += result["fe_hours"]
            total_be += result["be_hours"]
            total_integ += result["integration_hours"]

    # Determine team size if not specified
    if not team_size:
        team_size = determine_team_size(total_dev_hours)

    # Calculate cost using role-based timeline model (includes all overheads)
    cost_result = calculate_module_cost(total_dev_hours, team_size, strategy)

    # Calculate timeline
    timeline = calculate_timeline(cost_result["total_hours"], team_size)

    # Calculate confidence
    if all_module_results:
        avg_confidence = sum(m["confidence_weight"] for m in all_module_results) / len(all_module_results)
    else:
        avg_confidence = 0.5

    return {
        "strategy": strategy,
        "team_size": team_size,
        "modules": all_module_results,
        "summary": {
            "total_dev_hours": round(total_dev_hours, 1),
            "fe_hours": round(total_fe, 1),
            "be_hours": round(total_be, 1),
            "integration_hours": round(total_integ, 1),
            "total_hours": cost_result["total_hours"],
            "total_cost": cost_result["cost"],
            "cost_breakdown": cost_result["cost_breakdown"],
            "timeline_days": cost_result["timeline_days"],
            "timeline_weeks": timeline["weeks"],
            "team": timeline["team"],
            "confidence": round(avg_confidence, 2),
        },
    }


# ──────────────────────────────────────────────
#  Timeline Calculation
# ──────────────────────────────────────────────

def calculate_timeline(total_hours: float, team_size: str = "medium") -> dict:
    """Calculate timeline in weeks.

    Formula: weeks = total_hours / (team_dev_hours_per_day * 5)
    Enforces a minimum of 2 weeks (kickoff, setup, dev, QA, deployment).
    """
    teams = get_team_composition()
    team = teams["standard_teams"].get(team_size, teams["standard_teams"]["medium"])
    dev_hours_per_day = team.get("dev_hours_per_day", 48)
    raw_weeks = total_hours / (dev_hours_per_day * 5) if dev_hours_per_day > 0 else 0
    # No real project ships in under 2 weeks (kickoff + setup + dev + QA + deploy)
    weeks = max(raw_weeks, 2.0)

    return {
        "weeks": round(weeks, 1),
        "months": round(weeks / 4.33, 1),
        "team": {
            "size": team["size"],
            "roles": team["roles"],
            "dev_hours_per_day": dev_hours_per_day,
        },
    }


# ──────────────────────────────────────────────
#  Win Probability Calculation
# ──────────────────────────────────────────────

def calculate_win_probability(
    enabled_modules: list[str],
    total_modules: list[str],
    analyst_result: dict | None = None,
    architect_result: dict | None = None,
    estimator_result: dict | None = None,
    devils_advocate_result: dict | None = None,
) -> dict:
    """Calculate win probability based on feature coverage and cascade impacts.

    Factors:
        - Feature coverage (enabled/total)
        - Cascade impact of disabled modules
        - Compliance coverage
        - Confidence weights
        - Agent assessment quality
    """
    base_score = 0.65  # Starting baseline
    factors = []

    # Factor 1: Feature coverage
    if total_modules:
        coverage = len(enabled_modules) / len(total_modules)
    else:
        coverage = 1.0
    coverage_impact = (coverage - 0.5) * 0.3  # ±0.15 swing
    base_score += coverage_impact
    factors.append({
        "name": "Feature Coverage",
        "value": round(coverage * 100, 1),
        "impact": round(coverage_impact, 3),
        "description": f"{len(enabled_modules)}/{len(total_modules)} modules enabled",
    })

    # Factor 2: Cascade impacts of disabled modules
    disabled = set(m.lower() for m in total_modules) - set(m.lower() for m in enabled_modules)
    cascade_penalty = 0.0
    for mod_name in disabled:
        impact = get_cascade_impact(mod_name)
        if impact:
            cascade_penalty += impact["win_probability_impact"]
    base_score += cascade_penalty
    if cascade_penalty != 0:
        factors.append({
            "name": "Disabled Module Impact",
            "value": round(cascade_penalty * 100, 1),
            "impact": round(cascade_penalty, 3),
            "description": f"{len(disabled)} modules disabled with cascade effects",
        })

    # Factor 3: Requirements quality (from analyst)
    if analyst_result:
        reqs = analyst_result.get("requirements", [])
        risks = analyst_result.get("risks", [])
        high_risks = [r for r in risks if isinstance(r, dict) and r.get("severity") == "high"]

        req_quality = min(len(reqs) / 10, 1.0) * 0.1  # Up to +0.1 for thorough requirements
        risk_penalty = len(high_risks) * -0.02  # -0.02 per high risk

        base_score += req_quality + risk_penalty
        factors.append({
            "name": "Requirements Clarity",
            "value": len(reqs),
            "impact": round(req_quality + risk_penalty, 3),
            "description": f"{len(reqs)} requirements, {len(high_risks)} high risks",
        })

    # Factor 4: Technical confidence (from architect)
    if architect_result:
        tech_stack = architect_result.get("tech_stack", {})
        reasoning = architect_result.get("reasoning", "")
        tech_score = 0.05 if tech_stack else 0
        base_score += tech_score
        factors.append({
            "name": "Technical Approach",
            "value": "Defined" if tech_stack else "Undefined",
            "impact": round(tech_score, 3),
            "description": "Tech stack defined with reasoning" if reasoning else "Tech stack outlined",
        })

    # Factor 5: Estimate confidence
    if estimator_result:
        confidence = estimator_result.get("confidence_scores", {})
        if confidence:
            avg_conf = sum(confidence.values()) / len(confidence) if confidence else 0.5
            est_impact = (avg_conf - 0.5) * 0.1
            base_score += est_impact
            factors.append({
                "name": "Estimate Confidence",
                "value": round(avg_conf * 100, 1),
                "impact": round(est_impact, 3),
                "description": f"Average confidence: {avg_conf*100:.0f}%",
            })

    # Factor 6: Devil's advocate strength
    if devils_advocate_result:
        strength = devils_advocate_result.get("overall_strength", 5)
        da_impact = (strength - 5) * 0.02  # ±0.02 per point from neutral
        base_score += da_impact
        factors.append({
            "name": "Proposal Defensibility",
            "value": strength,
            "impact": round(da_impact, 3),
            "description": f"Strength rating: {strength}/10",
        })

    # Clamp to [0.05, 0.95]
    final_score = max(0.05, min(0.95, base_score))

    return {
        "score": round(final_score, 3),
        "percentage": round(final_score * 100, 1),
        "factors": factors,
        "grade": _score_to_grade(final_score),
    }


def _score_to_grade(score: float) -> str:
    if score >= 0.8:
        return "A"
    elif score >= 0.65:
        return "B"
    elif score >= 0.50:
        return "C"
    elif score >= 0.35:
        return "D"
    return "F"


# ──────────────────────────────────────────────
#  Recalculate on Toggle (Living Proposal)
# ──────────────────────────────────────────────

def recalculate_on_toggle(
    all_modules: list[dict],
    enabled_module_names: list[str],
    strategy: str,
    team_size: str | None = None,
) -> dict:
    """Recalculate everything when a feature is toggled in the Living Proposal.

    Args:
        all_modules: full list of {"name": str, "features": list[str]|None}
        enabled_module_names: names of currently enabled modules
        strategy: current strategy
        team_size: override team size (auto-determined if None)

    Returns:
        {"total_cost", "total_hours", "timeline_weeks", "team_size",
         "win_probability", "module_costs", "savings_vs_full"}
    """
    enabled_set = {m.lower() for m in enabled_module_names}

    # Separate enabled and disabled modules
    enabled_modules = [m for m in all_modules if m["name"].lower() in enabled_set]
    disabled_modules = [m for m in all_modules if m["name"].lower() not in enabled_set]

    # Calculate for enabled modules
    full_result = calculate_total_project(enabled_modules, strategy, team_size)

    # Calculate full project cost (all modules) for comparison
    full_all = calculate_total_project(all_modules, strategy, team_size)

    # Win probability
    win_prob = calculate_win_probability(
        enabled_modules=[m["name"] for m in enabled_modules],
        total_modules=[m["name"] for m in all_modules],
    )

    savings = full_all["summary"]["total_cost"] - full_result["summary"]["total_cost"]
    savings_pct = (savings / full_all["summary"]["total_cost"] * 100) if full_all["summary"]["total_cost"] > 0 else 0

    return {
        "total_cost": full_result["summary"]["total_cost"],
        "total_hours": full_result["summary"]["total_hours"],
        "timeline_weeks": full_result["summary"]["timeline_weeks"],
        "team_size": full_result["summary"]["team"]["size"] if "team" in full_result["summary"] else full_result["team_size"],
        "win_probability": win_prob,
        "module_costs": {
            m["module"]: {
                "dev_hours": m["dev_hours"],
                "features": len(m.get("features", [])),
            }
            for m in full_result.get("modules", [])
        },
        "savings_vs_full": {
            "amount": round(savings, 2),
            "percentage": round(savings_pct, 1),
        },
        "disabled_impacts": [
            {
                "module": m["name"],
                "impact": get_cascade_impact(m["name"]),
            }
            for m in disabled_modules
            if get_cascade_impact(m["name"])
        ],
    }


# ──────────────────────────────────────────────
#  Three-Strategy Comparison
# ──────────────────────────────────────────────

def generate_three_strategies(modules: list[dict]) -> dict:
    """Generate Conservative, Balanced, and Aggressive strategies side-by-side.

    Args:
        modules: list of {"name": str, "features": list[str]|None}

    Returns dict with keys: conservative, balanced, aggressive — each a full project calc.
    """
    strategies = {}
    for strategy in ("conservative", "balanced", "aggressive"):
        strategies[strategy] = calculate_total_project(modules, strategy)

    return strategies
