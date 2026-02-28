from __future__ import annotations

import json
import logging
from typing import AsyncGenerator

from config import PROMPTS_DIR, MODEL_FAST
from services.agents._llm import call_llm_streaming, extract_json
from services.knowledge_loader import get_knowledge_summary_for_estimator
from services.validation_layer import validate_module_names, validate_estimates
from services.calculation_engine import calculate_total_project, generate_three_strategies

logger = logging.getLogger(__name__)

# Progress hints emitted at token thresholds so the UI shows activity
_PROGRESS_HINTS = [
    (200, "Analyzing module costs..."),
    (600, "Running validation checks..."),
    (1000, "Building strategy options..."),
    (1500, "Finalizing confidence scores..."),
]


def _load_prompt() -> str:
    return (PROMPTS_DIR / "estimator.txt").read_text()


async def run_estimator(
    rfp_text: str,
    analyst_result: dict,
    architect_result: dict,
    interventions: list[dict] | None = None,
) -> AsyncGenerator[dict, None]:
    """Run The Estimator agent. Yields SSE-compatible event dicts."""

    system_prompt = _load_prompt()

    # Inject knowledge base context into system prompt
    knowledge_context = get_knowledge_summary_for_estimator()
    system_prompt += f"\n\n{knowledge_context}"

    user_content = (
        f"Modules:\n{json.dumps(architect_result.get('modules', []), indent=2)}\n\n"
        f"Tech Stack:\n{json.dumps(architect_result.get('tech_stack', {}), indent=2)}\n\n"
        f"Requirements count: {len(analyst_result.get('requirements', []))}\n"
        f"Compliance needs: {analyst_result.get('compliance_needs', [])}\n\n"
        f"RFP Summary:\n{analyst_result.get('summary', '')}"
    )
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    logger.info("Estimator: user_content length=%d chars", len(user_content))

    yield {"event": "agent_start", "agent": "estimator", "status": "Calculating estimates..."}

    full_response = ""
    char_count = 0
    hint_idx = 0
    try:
        async for chunk in call_llm_streaming(system_prompt, user_content, model=MODEL_FAST, max_tokens=16384, json_mode=True):
            full_response += chunk
            char_count += len(chunk)
            yield {"event": "agent_stream", "agent": "estimator", "chunk": chunk}

            # Emit progress hints at character thresholds
            while hint_idx < len(_PROGRESS_HINTS) and char_count >= _PROGRESS_HINTS[hint_idx][0]:
                yield {"event": "agent_insight", "agent": "estimator", "text": _PROGRESS_HINTS[hint_idx][1]}
                hint_idx += 1
    except Exception as e:
        yield {"event": "agent_insight", "agent": "estimator", "text": f"Estimation encountered an issue: {e}"}
        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete (partial)", "result": {"raw": full_response}}
        return

    try:
        parsed = _extract_json(full_response)

        # ── LAYER 2: Validate LLM output against knowledge base ──
        validation_notes = []
        feature_estimates = parsed.get("feature_estimates", [])
        for mod_est in feature_estimates:
            mod_name = mod_est.get("module_name", "")
            # Validate module name
            name_results = validate_module_names([mod_name])
            if name_results and name_results[0]["status"] == "fuzzy":
                matched = name_results[0]["matched"]
                validation_notes.append(f"Module '{mod_name}' matched to '{matched}' (fuzzy)")
                mod_est["canonical_name"] = matched
            elif name_results and name_results[0]["status"] == "unknown":
                validation_notes.append(f"Module '{mod_name}' not found in knowledge base — custom module")

            # Validate total hours against benchmark
            total_hours = mod_est.get("subtotal_hours", 0)
            status, data = validate_estimates(mod_name, total_hours)
            if status == "FLAGGED_LOW" and data:
                validation_notes.append(
                    f"WARNING: '{mod_name}' at {total_hours}h is below benchmark minimum "
                    f"({data['benchmark_min']}h). Adjusting to calculation engine values."
                )
            elif status == "FLAGGED_HIGH" and data:
                validation_notes.append(
                    f"WARNING: '{mod_name}' at {total_hours}h exceeds benchmark maximum "
                    f"({data['benchmark_max']}h × 2). Flagged for review."
                )

        if validation_notes:
            yield {
                "event": "agent_insight",
                "agent": "estimator",
                "text": f"Validation: {'; '.join(validation_notes[:3])}",
            }

        # ── LAYER 3: Use calculation engine for final numbers ──
        modules_for_calc = _extract_modules_for_calc(architect_result)
        if modules_for_calc:
            try:
                engine_strategies = generate_three_strategies(modules_for_calc)

                # Check if engine found actual dev hours (feature matching succeeded)
                has_dev_hours = any(
                    engine_strategies[k]["summary"]["total_dev_hours"] > 0
                    for k in ("conservative", "balanced", "aggressive")
                    if k in engine_strategies
                )

                if has_dev_hours:
                    # Engine matched features — use engine numbers
                    parsed = _merge_engine_results(parsed, engine_strategies)
                    yield {
                        "event": "agent_insight",
                        "agent": "estimator",
                        "text": "Costs validated by deterministic calculation engine (knowledge-base pricing rules applied)",
                    }
                else:
                    # Engine couldn't match features — use LLM hours + engine cost formula
                    parsed = _compute_costs_from_llm_hours(parsed)
                    yield {
                        "event": "agent_insight",
                        "agent": "estimator",
                        "text": "Costs computed using LLM feature hours with knowledge-base pricing rules ($20/hr dev, QA/BA/TL overhead)",
                    }
            except Exception as calc_err:
                yield {
                    "event": "agent_insight",
                    "agent": "estimator",
                    "text": f"Calculation engine note: {calc_err} — using LLM estimates as fallback",
                }

        # Emit confidence update
        scores = parsed.get("confidence_scores", {})
        if scores:
            yield {"event": "confidence_update", "scores": scores}

        # Emit clean human-readable insights
        for insight in _build_insights(parsed):
            yield {"event": "agent_insight", "agent": "estimator", "text": insight}

        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete", "result": parsed}
    except Exception as exc:
        logger.warning(
            "Estimator JSON parsing failed: %s | Response length: %d chars | Tail: %s",
            exc, len(full_response), full_response[-300:] if full_response else "(empty)",
        )
        yield {
            "event": "agent_insight",
            "agent": "estimator",
            "text": "Completed cost estimation (unstructured output)",
        }
        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete (raw)", "result": {"raw": full_response}}


def _build_insights(parsed: dict) -> list[str]:
    """Extract human-readable insights from parsed estimator output."""
    insights = []

    estimates = parsed.get("feature_estimates", [])
    if estimates:
        total_hours = sum(m.get("subtotal_hours", 0) for m in estimates)
        total_fe = sum(
            sum(f.get("hours_frontend", 0) for f in m.get("features", []))
            for m in estimates
        )
        total_be = sum(
            sum(f.get("hours_backend", 0) for f in m.get("features", []))
            for m in estimates
        )
        # Find most expensive module
        most_expensive = max(estimates, key=lambda m: m.get("subtotal_hours", 0)) if estimates else None
        me_name = most_expensive.get("module_name", "Unknown") if most_expensive else ""
        me_hours = most_expensive.get("subtotal_hours", 0) if most_expensive else 0

        insights.append(
            f"Estimated {total_hours:,} total development hours across {len(estimates)} modules "
            f"({total_fe:,}h frontend, {total_be:,}h backend)"
        )
        if me_name:
            insights.append(
                f"Most complex module: {me_name} at {me_hours:,} hours "
                f"({me_hours/total_hours*100:.0f}% of total scope)"
            )

    strategies = parsed.get("strategies", {})
    for key in ["conservative", "balanced", "aggressive"]:
        s = strategies.get(key, {})
        if s:
            cost = s.get("total_cost", 0)
            weeks = s.get("timeline_weeks", "?")
            team = s.get("team_size", "?")
            desc = s.get("description", "")
            risk = s.get("risk_level", "")
            cost_str = f"${cost:,.0f}" if isinstance(cost, (int, float)) else str(cost)
            features = len(s.get("features_included", []))
            label = {"conservative": "Conservative", "balanced": "Balanced", "aggressive": "Aggressive"}[key]
            detail = f" — {desc[:100]}" if desc else ""
            insights.append(f"{label}: {cost_str} · {weeks} weeks · {team}-person team · {features} features · {risk} risk{detail}")

    scores = parsed.get("confidence_scores", {})
    overall = scores.get("overall", 0)
    if overall:
        pct = round(overall * 100)
        lowest_key = min(scores, key=lambda k: scores[k] if k != "overall" else 1)
        lowest_val = round(scores.get(lowest_key, 0) * 100)
        insights.append(
            f"Overall confidence: {pct}%. "
            f"Lowest confidence area: {lowest_key} at {lowest_val}% — may need client clarification."
        )

    return insights


async def challenge_architect(architect_result: dict, estimator_result: dict) -> dict | None:
    """Challenge the Architect if any module is too expensive for the balanced budget."""
    from config import PROMPTS_DIR
    from services.agents._llm import call_llm

    strategies = estimator_result.get("strategies", {})
    balanced = strategies.get("balanced", {})
    feature_estimates = estimator_result.get("feature_estimates", [])

    # Find the most expensive module
    if not feature_estimates:
        return None
    most_expensive = max(feature_estimates, key=lambda m: m.get("subtotal_hours", 0))
    total_hours = sum(m.get("subtotal_hours", 0) for m in feature_estimates)

    # Only challenge if one module takes >35% of total hours
    if most_expensive.get("subtotal_hours", 0) < total_hours * 0.35:
        return None

    debate_prompt = (PROMPTS_DIR / "debate.txt").read_text()
    debate_prompt = debate_prompt.replace("{role}", "The Estimator (pragmatic, budget-focused)")
    debate_prompt = debate_prompt.replace("{challenging_or_responding}", "challenging")
    debate_prompt = debate_prompt.replace("{other_agent}", "The Architect")

    user_content = (
        f"The most expensive module is '{most_expensive.get('module', 'Unknown')}' "
        f"at {most_expensive.get('subtotal_hours', 0)} hours ({most_expensive.get('subtotal_hours', 0)/total_hours*100:.0f}% of total).\n\n"
        f"Balanced strategy budget: ${balanced.get('total_cost', 'N/A')}\n"
        f"Timeline: {balanced.get('timeline_weeks', 'N/A')} weeks\n\n"
        f"Challenge the scope of this module. Suggest what can be phased or simplified."
    )

    try:
        response = await call_llm(debate_prompt, user_content)
        result = _extract_json(response)
        result["from"] = "estimator"
        result["to"] = "architect"
        return result
    except Exception:
        return None


def _compute_costs_from_llm_hours(parsed: dict) -> dict:
    """When engine can't match features, use LLM feature hours + engine cost formula.

    This preserves the knowledge-base pricing rules ($20/hr dev, QA/BA/TL overhead,
    deployment, documentation, UAT, buffer) while using the LLM's per-feature hours.
    Strategy differentiation comes from MoSCoW priorities.
    """
    from services.calculation_engine import (
        calculate_module_cost, determine_team_size, calculate_timeline
    )

    feature_estimates = parsed.get("feature_estimates", [])
    strategies = parsed.get("strategies", {})

    # Collect all features with hours and priorities
    all_features = []
    for mod in feature_estimates:
        for feat in mod.get("features", []):
            all_features.append({
                "id": feat.get("feature_id", ""),
                "fe": feat.get("hours_frontend", 0),
                "be": feat.get("hours_backend", 0),
                "priority": feat.get("priority", "could"),
            })

    # Strategy → which MoSCoW priorities to include
    priority_map = {
        "conservative": {"must"},
        "balanced": {"must", "should"},
        "aggressive": {"must", "should", "could", "wont"},
    }

    for key in ("conservative", "balanced", "aggressive"):
        if key not in strategies:
            continue

        allowed = priority_map[key]
        included = [f for f in all_features if f["priority"] in allowed]
        dev_hours = sum(f["fe"] + f["be"] for f in included)

        if dev_hours <= 0:
            continue

        team_size = determine_team_size(dev_hours)
        cost_result = calculate_module_cost(dev_hours, team_size, key)
        timeline = calculate_timeline(cost_result["total_hours"], team_size)

        strategies[key]["total_cost"] = cost_result["cost"]
        strategies[key]["total_hours"] = cost_result["total_hours"]
        strategies[key]["timeline_weeks"] = timeline["weeks"]
        strategies[key]["team_size"] = timeline["team"]["size"]
        strategies[key]["cost_breakdown"] = cost_result["cost_breakdown"]
        strategies[key]["engine_breakdown"] = {
            "dev_hours": dev_hours,
            "fe_hours": sum(f["fe"] for f in included),
            "be_hours": sum(f["be"] for f in included),
            "cost_breakdown": cost_result["cost_breakdown"],
        }
        strategies[key]["features_included"] = [f["id"] for f in included]

    parsed["strategies"] = strategies
    return parsed


def _extract_modules_for_calc(architect_result: dict) -> list[dict]:
    """Extract module info from architect result for calculation engine."""
    modules = architect_result.get("modules", [])
    result = []
    for mod in modules:
        name = mod.get("name", "")
        features = [f.get("name", "") for f in mod.get("features", []) if f.get("name")]
        result.append({"name": name, "features": features if features else None})
    return result


def _merge_engine_results(parsed: dict, engine_strategies: dict) -> dict:
    """Merge calculation engine results into LLM-parsed output.

    The engine provides authoritative cost/timeline numbers.
    The LLM provides classifications, descriptions, and feature lists.
    """
    strategies = parsed.get("strategies", {})
    for key in ("conservative", "balanced", "aggressive"):
        if key in engine_strategies and key in strategies:
            engine = engine_strategies[key]["summary"]
            llm_strategy = strategies[key]
            # Override cost and timeline with engine values
            llm_strategy["total_cost"] = engine["total_cost"]
            llm_strategy["total_hours"] = engine["total_hours"]
            llm_strategy["timeline_weeks"] = engine["timeline_weeks"]
            llm_strategy["team_size"] = engine.get("team", {}).get("size", llm_strategy.get("team_size"))
            llm_strategy["cost_breakdown"] = engine.get("cost_breakdown", {})
            llm_strategy["engine_breakdown"] = {
                "dev_hours": engine["total_dev_hours"],
                "fe_hours": engine["fe_hours"],
                "be_hours": engine["be_hours"],
                "cost_breakdown": engine.get("cost_breakdown", {}),
            }
        elif key in engine_strategies and key not in strategies:
            # Engine generated a strategy the LLM didn't — add it
            engine = engine_strategies[key]["summary"]
            strategies[key] = {
                "name": key.title(),
                "description": f"{key.title()} strategy calculated by estimation engine",
                "total_cost": engine["total_cost"],
                "total_hours": engine["total_hours"],
                "timeline_weeks": engine["timeline_weeks"],
                "team_size": engine.get("team", {}).get("size", 6),
                "features_included": [],
                "risk_level": {"conservative": "low", "balanced": "medium", "aggressive": "high"}[key],
            }
    parsed["strategies"] = strategies
    return parsed


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response — delegates to robust extract_json."""
    return extract_json(text)
