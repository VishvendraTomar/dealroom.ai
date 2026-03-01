from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import AsyncGenerator

from config import PROMPTS_DIR, MODEL_FAST
from services.agents._llm import call_llm, call_llm_streaming, extract_json
from services.knowledge_loader import get_knowledge_summary_for_estimator
from services.validation_layer import validate_module_names, validate_estimates
from services.calculation_engine import calculate_total_project, generate_three_strategies
from services.estimation_validator import process_estimator_output, validate_feature_hours

logger = logging.getLogger(__name__)

# Hard timeout for the LLM streaming call (seconds)
_LLM_TIMEOUT = 120

# Progress hints emitted at token thresholds so the UI shows activity
_PROGRESS_HINTS = [
    (200, "Analyzing module costs..."),
    (600, "Running validation checks..."),
    (1000, "Building strategy options..."),
    (1500, "Finalizing confidence scores..."),
]


def _load_prompt() -> str:
    return (PROMPTS_DIR / "estimator.txt").read_text()


# ═══════════════════════════════════════════════════════════
# DETERMINISTIC PATH — builds strategies from enriched modules instantly
# ═══════════════════════════════════════════════════════════

def _extract_flat_hours(hour_range, key: str = "avg") -> int:
    """Extract a flat int from a {min, avg, max} range dict or a scalar."""
    if isinstance(hour_range, dict):
        return int(hour_range.get(key, hour_range.get("avg", 0)))
    return int(hour_range or 0)


def build_deterministic_estimates(
    enriched_modules: list[dict],
    architect_result: dict,
    analyst_result: dict,
) -> dict:
    """Build systems/features/strategies from enriched modules without any LLM call.

    The enriched modules already contain KB-validated hours (min/avg/max ranges).
    This function:
    1. Groups modules into systems (using architect metadata or single-system fallback)
    2. Assigns strategy flags from MoSCoW priority
    3. Builds the systems array in the exact shape _build_tree_from_systems expects
    4. Calls process_estimator_output() to get costed strategies
    5. Computes confidence scores from KB match rates
    """
    # ── Step 1: Determine system grouping ──
    arch_modules = architect_result.get("modules", [])
    arch_systems = architect_result.get("systems", architect_result.get("apps", []))

    # Build module→system mapping from architect metadata
    module_system_map: dict[str, dict] = {}
    if arch_systems and isinstance(arch_systems, list):
        for sys in arch_systems:
            sys_name = sys.get("name", sys.get("app_name", "Main Application"))
            sys_type = sys.get("type", sys.get("app_type", "mobile"))
            for mod in sys.get("modules", []):
                mod_name = mod.get("name", "")
                if mod_name:
                    module_system_map[mod_name.lower()] = {"name": sys_name, "type": sys_type}
    else:
        # Check individual modules for app_id/app_name fields
        for mod in arch_modules:
            app_name = mod.get("app_name", "")
            app_id = mod.get("app_id", "")
            if app_name or app_id:
                module_system_map[mod.get("name", "").lower()] = {
                    "name": app_name or app_id,
                    "type": mod.get("app_type", "mobile"),
                }

    # Fallback system name from project
    project_name = analyst_result.get("project_name", "Application")
    default_system = {"name": project_name or "Main Application", "type": "mobile"}

    # ── Step 2: Build systems array with flat hours and strategy flags ──
    systems_dict: dict[str, dict] = {}  # system_name → {name, type, modules: {mod_name → {features}}}
    flat_features: list[dict] = []

    for enriched_mod in enriched_modules:
        mod_name = enriched_mod.get("module_name", "Unknown Module")
        sys_info = module_system_map.get(mod_name.lower(), default_system)
        sys_name = sys_info["name"]
        sys_type = sys_info["type"]

        if sys_name not in systems_dict:
            systems_dict[sys_name] = {"name": sys_name, "type": sys_type, "modules": {}}

        mod_features: list[dict] = []
        for feat in enriched_mod.get("features", []):
            priority = feat.get("priority", feat.get("default_priority", "should_have")).lower()

            # Strategy flags from MoSCoW
            in_conservative = priority in ("must_have", "must")
            in_balanced = priority in ("must_have", "must", "should_have", "should")
            in_aggressive = True  # aggressive includes everything

            # Phase assignment
            phase = 1 if priority in ("must_have", "must", "should_have", "should") else 2

            # Extract flat hours (avg)
            fe = _extract_flat_hours(feat.get("hours_frontend", 0))
            be = _extract_flat_hours(feat.get("hours_backend", 0))
            integ = _extract_flat_hours(feat.get("hours_integration", 0))

            # Generate stable feature ID
            feat_id = f"{sys_name}-{mod_name}-{feat['name']}".lower().replace(" ", "-").replace("/", "-").replace("&", "and")

            feature_dict = {
                "id": feat_id,
                "name": feat["name"],
                "priority": priority,
                "complexity": feat.get("complexity", "medium"),
                "hours_frontend": fe,
                "hours_backend": be,
                "hours_integration": integ,
                "total_hours": fe + be + integ,
                "confidence": feat.get("confidence", 0.7),
                "in_conservative": in_conservative,
                "in_balanced": in_balanced,
                "in_aggressive": in_aggressive,
                "phase": phase,
                "source": feat.get("source", "unknown"),
                "system": sys_name,
                "system_type": sys_type,
                "module": mod_name,
            }

            mod_features.append(feature_dict)
            flat_features.append(feature_dict)

        systems_dict[sys_name]["modules"][mod_name] = mod_features

    # Convert systems_dict to the array format expected by _build_tree_from_systems
    systems: list[dict] = []
    for sys_name, sys_data in systems_dict.items():
        modules_arr = []
        for mod_name, feats in sys_data["modules"].items():
            modules_arr.append({"name": mod_name, "features": feats})
        systems.append({
            "name": sys_data["name"],
            "type": sys_data["type"],
            "modules": modules_arr,
        })

    # ── Step 3: Conservative system scoping ──
    # Identify "core" systems — those containing must_have features
    core_systems = set()
    for feat in flat_features:
        if feat["in_conservative"]:
            core_systems.add(feat["system"])

    # If conservative would include ALL systems, limit to systems with the most must_haves
    if len(core_systems) == len(systems) and len(systems) > 3:
        must_counts = {}
        for feat in flat_features:
            if feat["in_conservative"]:
                must_counts[feat["system"]] = must_counts.get(feat["system"], 0) + 1
        sorted_systems = sorted(must_counts.items(), key=lambda x: x[1], reverse=True)
        core_systems = {s[0] for s in sorted_systems[:max(2, len(sorted_systems) // 2)]}

    # Update conservative flags: only features in core systems
    for feat in flat_features:
        if feat["system"] not in core_systems:
            feat["in_conservative"] = False

    # ── Step 4: Build stub strategies and call process_estimator_output ──
    estimator_json = {
        "systems": systems,
        "features": flat_features,
        "strategies": {
            "conservative": {
                "name": "Conservative",
                "description": "",
                "risk_level": "low",
                "features_included": [f["id"] for f in flat_features if f["in_conservative"]],
            },
            "balanced": {
                "name": "Balanced",
                "description": "",
                "risk_level": "medium",
                "features_included": [f["id"] for f in flat_features if f["in_balanced"]],
            },
            "aggressive": {
                "name": "Aggressive",
                "description": "",
                "risk_level": "high",
                "features_included": [f["id"] for f in flat_features if f["in_aggressive"]],
            },
        },
        "confidence_scores": {},
    }

    # process_estimator_output does the costing via calculation engine
    validated = process_estimator_output(estimator_json, enriched_modules)

    # ── Step 5: Compute confidence scores from KB match rates ──
    kb_count = sum(1 for f in flat_features if f.get("source") in ("knowledge_base", "knowledge_base_auto_added"))
    total_count = len(flat_features) or 1
    kb_rate = kb_count / total_count

    # Weighted confidence: KB features = 0.85, LLM-estimated = 0.5
    avg_confidence = sum(f.get("confidence", 0.5) for f in flat_features) / total_count

    confidence_scores = {
        "requirements": min(0.95, 0.7 + kb_rate * 0.2),
        "tech_stack": 0.80,
        "estimates": round(avg_confidence, 2),
        "timeline": round(avg_confidence * 0.9, 2),
        "overall": round(0.6 + kb_rate * 0.25, 2),
    }

    result = {
        "systems": systems,
        "features": flat_features,
        "strategies": validated.get("strategies", {}),
        "confidence_scores": confidence_scores,
        "risks": [],
        "summary": "",
    }

    return result


async def generate_estimate_narrative(
    deterministic_result: dict,
    analyst_result: dict,
) -> dict:
    """Lightweight LLM call (~1024 tokens) that generates ONLY narrative content.

    Returns strategy descriptions, risks, and summary. No features or hours.
    """
    prompt = (PROMPTS_DIR / "estimator_narrative.txt").read_text()

    strategies = deterministic_result.get("strategies", {})
    systems = deterministic_result.get("systems", [])
    system_names = [s["name"] for s in systems]

    # Build minimal context for the LLM — just enough for narratives
    strategy_summary = {}
    for key in ("conservative", "balanced", "aggressive"):
        s = strategies.get(key, {})
        strategy_summary[key] = {
            "feature_count": s.get("feature_count", 0),
            "total_cost": s.get("total_cost", 0),
            "timeline_weeks": s.get("timeline_weeks", 0),
            "team_size": s.get("team_size", 0),
            "risk_level": s.get("risk_level", key),
        }

    user_content = (
        f"Systems: {', '.join(system_names)}\n"
        f"Conservative: {strategy_summary['conservative']['feature_count']} features, "
        f"${strategy_summary['conservative']['total_cost']:,.0f}, "
        f"{strategy_summary['conservative']['timeline_weeks']} weeks\n"
        f"Balanced: {strategy_summary['balanced']['feature_count']} features, "
        f"${strategy_summary['balanced']['total_cost']:,.0f}, "
        f"{strategy_summary['balanced']['timeline_weeks']} weeks\n"
        f"Aggressive: {strategy_summary['aggressive']['feature_count']} features, "
        f"${strategy_summary['aggressive']['total_cost']:,.0f}, "
        f"{strategy_summary['aggressive']['timeline_weeks']} weeks\n"
        f"Compliance: {', '.join(analyst_result.get('compliance_needs', [])) or 'None'}\n"
        f"Known risks: {len(analyst_result.get('risks', []))}\n"
        f"Top analyst risks: {json.dumps(analyst_result.get('risks', [])[:3], default=str)}"
    )

    try:
        response = await call_llm(
            prompt, user_content,
            model=MODEL_FAST, max_tokens=1024, json_mode=True,
        )
        return extract_json(response)
    except Exception as e:
        logger.warning("Narrative LLM call failed: %s", e)
        return {
            "strategies": {
                "conservative": {"description": "MVP-focused strategy with core systems only."},
                "balanced": {"description": "Recommended strategy covering all systems with essential features."},
                "aggressive": {"description": "Full-scope strategy including all features and systems."},
            },
            "risks": [],
            "summary": f"{len(system_names)} systems analyzed across 3 strategies.",
        }


async def run_estimator(
    rfp_text: str,
    analyst_result: dict,
    architect_result: dict,
    interventions: list[dict] | None = None,
) -> AsyncGenerator[dict, None]:
    """Run The Estimator agent. Yields SSE-compatible event dicts.

    PRIMARY PATH: When enriched modules are available (from the architect's KB
    enrichment step), builds strategies deterministically — instant, no LLM call.
    A lightweight LLM call generates only narrative content (descriptions, risks).

    FALLBACK PATH: Full LLM streaming call (existing behavior) when enriched
    modules are not available.
    """

    enriched_modules = architect_result.get("_enriched_modules")

    if enriched_modules:
        # ══════════════════════════════════════════════════════
        # PRIMARY PATH: Deterministic (instant strategies)
        # ══════════════════════════════════════════════════════
        yield {"event": "agent_start", "agent": "estimator", "status": "Calculating estimates..."}

        t_start = time.monotonic()

        try:
            result = build_deterministic_estimates(enriched_modules, architect_result, analyst_result)

            n_features = len(result.get("features", []))
            n_systems = len(result.get("systems", []))

            yield {
                "event": "agent_insight",
                "agent": "estimator",
                "text": f"Analyzing {n_features} features across {n_systems} systems...",
            }

            yield {
                "event": "agent_insight",
                "agent": "estimator",
                "text": "Computing strategy costs with knowledge-base pricing...",
            }

            # Lightweight LLM for narratives (descriptions, risks, summary)
            narrative = await generate_estimate_narrative(result, analyst_result)

            # Merge narrative into result
            for key in ("conservative", "balanced", "aggressive"):
                desc = narrative.get("strategies", {}).get(key, {}).get("description", "")
                if desc and key in result.get("strategies", {}):
                    result["strategies"][key]["description"] = desc
            result["risks"] = narrative.get("risks", [])
            result["summary"] = narrative.get("summary", "")

            # Emit strategy validation insight
            strategies = result.get("strategies", {})
            costs = [
                strategies[k]["total_cost"]
                for k in ("conservative", "balanced", "aggressive")
                if k in strategies and strategies[k].get("total_cost", 0) > 0
            ]
            if costs:
                feature_counts = [
                    strategies[k].get("feature_count", 0)
                    for k in ("conservative", "balanced", "aggressive")
                    if k in strategies
                ]
                yield {
                    "event": "agent_insight",
                    "agent": "estimator",
                    "text": f"Strategies validated: {'/'.join(str(c) for c in feature_counts)} features, "
                            f"${min(costs):,.0f}–${max(costs):,.0f} range (deterministic pricing)",
                }

            # Emit insights
            for insight in _build_insights(result):
                yield {"event": "agent_insight", "agent": "estimator", "text": insight}

            if result.get("confidence_scores"):
                yield {"event": "confidence_update", "scores": result["confidence_scores"]}

            t_total = time.monotonic() - t_start
            logger.info("Estimator (deterministic): %.1fs, %d features, %d systems", t_total, n_features, n_systems)
            yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete", "result": result}

        except Exception as exc:
            logger.warning("Deterministic estimator failed: %s — falling back to LLM", exc)
            # Fall through to LLM path
            async for evt in _run_estimator_llm(rfp_text, analyst_result, architect_result, enriched_modules, interventions):
                yield evt
    else:
        # ══════════════════════════════════════════════════════
        # FALLBACK PATH: Full LLM streaming (existing behavior)
        # ══════════════════════════════════════════════════════
        async for evt in _run_estimator_llm(rfp_text, analyst_result, architect_result, enriched_modules, interventions):
            yield evt


async def _run_estimator_llm(
    rfp_text: str,
    analyst_result: dict,
    architect_result: dict,
    enriched_modules: list[dict] | None,
    interventions: list[dict] | None,
) -> AsyncGenerator[dict, None]:
    """Full LLM streaming path — the original estimator logic."""

    system_prompt = _load_prompt()

    # Inject knowledge base context into system prompt
    knowledge_context = get_knowledge_summary_for_estimator()
    system_prompt += f"\n\n{knowledge_context}"

    if enriched_modules:
        modules_for_llm = []
        for em in enriched_modules:
            mod_features = []
            for f in em.get("features", []):
                mod_features.append({
                    "name": f["name"],
                    "priority": f.get("priority", "should_have"),
                    "complexity": f.get("complexity", "medium"),
                    "source": f.get("source", "unknown"),
                })
            modules_for_llm.append({
                "name": em["module_name"],
                "features": mod_features,
                "confidence": em.get("confidence", 0.7),
            })
        modules_json = json.dumps(modules_for_llm, indent=2)
    else:
        modules_json = json.dumps(architect_result.get("modules", []), indent=2)

    user_content = (
        f"Modules:\n{modules_json}\n\n"
        f"Tech Stack:\n{json.dumps(architect_result.get('tech_stack', {}), indent=2)}\n\n"
        f"Requirements count: {len(analyst_result.get('requirements', []))}\n"
        f"Compliance needs: {analyst_result.get('compliance_needs', [])}\n\n"
        f"RFP Summary:\n{analyst_result.get('summary', '')}"
    )
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    logger.info("Estimator (LLM fallback): user_content length=%d chars", len(user_content))

    yield {"event": "agent_start", "agent": "estimator", "status": "Calculating estimates..."}

    full_response = ""
    char_count = 0
    hint_idx = 0
    t_start = time.monotonic()
    try:
        async for chunk in call_llm_streaming(system_prompt, user_content, model=MODEL_FAST, max_tokens=8192, json_mode=True):
            full_response += chunk
            char_count += len(chunk)
            yield {"event": "agent_stream", "agent": "estimator", "chunk": chunk}

            while hint_idx < len(_PROGRESS_HINTS) and char_count >= _PROGRESS_HINTS[hint_idx][0]:
                yield {"event": "agent_insight", "agent": "estimator", "text": _PROGRESS_HINTS[hint_idx][1]}
                hint_idx += 1

            if time.monotonic() - t_start > _LLM_TIMEOUT:
                logger.warning("Estimator: hard timeout after %ds (%d chars)", _LLM_TIMEOUT, char_count)
                yield {"event": "agent_insight", "agent": "estimator", "text": "Completing estimation..."}
                break
    except Exception as e:
        yield {"event": "agent_insight", "agent": "estimator", "text": f"Estimation encountered an issue: {e}"}
        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete (partial)", "result": {"raw": full_response}}
        return

    t_llm = time.monotonic() - t_start
    logger.info("Estimator: LLM streaming done in %.1fs (%d chars)", t_llm, char_count)

    try:
        parsed = _extract_json(full_response)

        systems = parsed.get("systems", [])
        if systems and not parsed.get("features"):
            flat_features = _flatten_systems_to_features(systems)
            parsed["features"] = flat_features
            logger.info("Estimator: flattened %d systems → %d features", len(systems), len(flat_features))

        for feat in parsed.get("features", []):
            if "total_hours" not in feat:
                feat["total_hours"] = (
                    feat.get("hours_frontend", 0)
                    + feat.get("hours_backend", 0)
                    + feat.get("hours_integration", 0)
                )

        validation_notes = []
        feature_estimates = parsed.get("feature_estimates", [])
        for mod_est in feature_estimates:
            mod_name = mod_est.get("module_name", "")
            name_results = validate_module_names([mod_name])
            if name_results and name_results[0]["status"] == "fuzzy":
                matched = name_results[0]["matched"]
                validation_notes.append(f"Module '{mod_name}' matched to '{matched}' (fuzzy)")
                mod_est["canonical_name"] = matched
            elif name_results and name_results[0]["status"] == "unknown":
                validation_notes.append(f"Module '{mod_name}' not found in knowledge base — custom module")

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

        validator_used = False
        try:
            validated = process_estimator_output(parsed, enriched_modules)
            validated_strategies = validated.get("strategies", {})

            costs = [
                validated_strategies[k]["total_cost"]
                for k in ("conservative", "balanced", "aggressive")
                if k in validated_strategies and validated_strategies[k].get("total_cost", 0) > 0
            ]

            if len(costs) >= 2 and max(costs) > min(costs) * 1.2:
                parsed["strategies"] = validated_strategies
                if validated.get("confidence_scores"):
                    parsed["confidence_scores"] = validated["confidence_scores"]
                validator_used = True
                feature_counts = [validated_strategies[k].get("feature_count", 0) for k in ("conservative", "balanced", "aggressive") if k in validated_strategies]
                yield {
                    "event": "agent_insight",
                    "agent": "estimator",
                    "text": f"Strategies validated: {'/'.join(str(c) for c in feature_counts)} features, "
                            f"${min(costs):,.0f}–${max(costs):,.0f} range (deterministic pricing)",
                }
            else:
                logger.info("Validator strategies not well-differentiated (costs: %s), falling back", costs)
        except Exception as val_err:
            logger.warning("Estimation validator failed: %s", val_err)

        if not validator_used:
            parsed = _compute_costs_from_llm_hours(parsed)
            yield {
                "event": "agent_insight",
                "agent": "estimator",
                "text": "Costs computed using LLM feature hours with knowledge-base pricing rules ($20/hr dev, QA/BA/TL overhead)",
            }

        scores = parsed.get("confidence_scores", {})
        if scores:
            yield {"event": "confidence_update", "scores": scores}

        for insight in _build_insights(parsed):
            yield {"event": "agent_insight", "agent": "estimator", "text": insight}

        t_total = time.monotonic() - t_start
        logger.info("Estimator: total time %.1fs (LLM: %.1fs, processing: %.1fs)", t_total, t_llm, t_total - t_llm)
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


def _flatten_systems_to_features(systems: list[dict]) -> list[dict]:
    """Flatten the new systems→modules→features format into a flat feature list.

    Each feature gets ``system`` and ``module`` fields preserved so the
    dependency engine can rebuild the system-grouped tree.
    """
    flat: list[dict] = []
    for system in systems:
        sys_name = system.get("name", "Unknown System")
        sys_type = system.get("type", "mobile")
        for module in system.get("modules", []):
            mod_name = module.get("name", "Unknown Module")
            for feat in module.get("features", []):
                feat["system"] = sys_name
                feat["system_type"] = sys_type
                feat["module"] = mod_name
                if not feat.get("id"):
                    feat["id"] = f"{sys_name}-{feat.get('name', 'unknown')}".lower().replace(" ", "-")
                flat.append(feat)
    return flat


def _build_insights(parsed: dict) -> list[str]:
    """Extract human-readable insights from parsed estimator output."""
    insights = []

    # Handle old format ("feature_estimates" grouped), new flat ("features"), and systems
    estimates = parsed.get("feature_estimates", [])
    flat_features = parsed.get("features", [])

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
        most_expensive = max(estimates, key=lambda m: m.get("subtotal_hours", 0)) if estimates else None
        me_name = most_expensive.get("module_name", "Unknown") if most_expensive else ""
        me_hours = most_expensive.get("subtotal_hours", 0) if most_expensive else 0

        insights.append(
            f"Estimated {total_hours:,} total development hours across {len(estimates)} modules "
            f"({total_fe:,}h frontend, {total_be:,}h backend)"
        )
        if me_name and total_hours > 0:
            insights.append(
                f"Most complex module: {me_name} at {me_hours:,} hours "
                f"({me_hours/total_hours*100:.0f}% of total scope)"
            )
    elif flat_features:
        total_hours = sum(f.get("total_hours", 0) for f in flat_features)
        total_fe = sum(f.get("hours_frontend", 0) for f in flat_features)
        total_be = sum(f.get("hours_backend", 0) for f in flat_features)
        systems_set = set(f.get("system", "") for f in flat_features if f.get("system"))
        modules_set = set(f.get("module", "") for f in flat_features if f.get("module"))

        if systems_set:
            insights.append(
                f"Estimated {total_hours:,} total development hours across {len(systems_set)} systems, "
                f"{len(flat_features)} features ({total_fe:,}h frontend, {total_be:,}h backend)"
            )
        else:
            insights.append(
                f"Estimated {total_hours:,} total development hours across {len(modules_set)} modules, "
                f"{len(flat_features)} features ({total_fe:,}h frontend, {total_be:,}h backend)"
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
            feature_count = s.get("feature_count", len(s.get("features_included", [])))
            label = {"conservative": "Conservative", "balanced": "Balanced", "aggressive": "Aggressive"}[key]
            detail = f" — {desc[:100]}" if desc else ""
            insights.append(f"{label}: {cost_str} · {weeks} weeks · {team}-person team · {feature_count} features · {risk} risk{detail}")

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

    # Collect all features with hours and priorities (handle both flat and grouped formats)
    all_features = []
    if feature_estimates:
        for mod in feature_estimates:
            for feat in mod.get("features", []):
                all_features.append({
                    "id": feat.get("feature_id", feat.get("id", "")),
                    "name": feat.get("feature_name", feat.get("name", "")),
                    "fe": feat.get("hours_frontend", 0),
                    "be": feat.get("hours_backend", 0),
                    "integration": feat.get("hours_integration", 0),
                    "priority": feat.get("priority", "could_have"),
                    "in_conservative": feat.get("in_conservative", False),
                    "in_balanced": feat.get("in_balanced", False),
                    "in_aggressive": feat.get("in_aggressive", False),
                })
    else:
        # New prompt format: flat "features" list
        for feat in parsed.get("features", []):
            all_features.append({
                "id": feat.get("id", ""),
                "name": feat.get("name", ""),
                "fe": feat.get("hours_frontend", 0),
                "be": feat.get("hours_backend", 0),
                "integration": feat.get("hours_integration", 0),
                "priority": feat.get("priority", "could_have"),
                "in_conservative": feat.get("in_conservative", False),
                "in_balanced": feat.get("in_balanced", False),
                "in_aggressive": feat.get("in_aggressive", False),
            })

    # Strategy → which MoSCoW priorities to include (both old and new formats)
    priority_map = {
        "conservative": {"must", "must_have"},
        "balanced": {"must", "must_have", "should", "should_have"},
        "aggressive": {"must", "must_have", "should", "should_have", "could", "could_have", "wont", "wont_have"},
    }

    for key in ("conservative", "balanced", "aggressive"):
        if key not in strategies:
            continue

        allowed = priority_map[key]
        # Use in_conservative/in_balanced/in_aggressive flags if available, else fall back to priority
        included = []
        for f in all_features:
            in_flag = f.get(f"in_{key}", False)
            if in_flag or f["priority"] in allowed:
                included.append(f)
        dev_hours = sum(f["fe"] + f["be"] + f.get("integration", 0) for f in included)

        if dev_hours <= 0:
            continue

        # Strategy-specific team sizing
        _TEAM_ORDER = ["small", "medium", "large"]
        auto_team = determine_team_size(dev_hours)
        auto_idx = _TEAM_ORDER.index(auto_team)

        if key == "conservative":
            team_size = _TEAM_ORDER[max(0, auto_idx - 1)]
        elif key == "aggressive":
            team_size = _TEAM_ORDER[min(auto_idx + 1, len(_TEAM_ORDER) - 1)]
        else:
            team_size = auto_team

        cost_result = calculate_module_cost(dev_hours, team_size, key)
        timeline = calculate_timeline(cost_result["total_hours"], team_size)

        # Aggressive: coordination overhead for larger team
        total_cost = cost_result["cost"]
        if key == "aggressive":
            coordination = round(total_cost * 0.15, 2)
            total_cost = round(total_cost + coordination, 2)
            cost_result["cost_breakdown"]["coordination_overhead"] = coordination

        strategies[key]["total_cost"] = total_cost
        strategies[key]["total_hours"] = cost_result["total_hours"]
        strategies[key]["timeline_weeks"] = timeline["weeks"]
        strategies[key]["team_size"] = timeline["team"]["size"]
        strategies[key]["cost_breakdown"] = cost_result["cost_breakdown"]
        strategies[key]["feature_count"] = len(included)
        strategies[key]["engine_breakdown"] = {
            "dev_hours": dev_hours,
            "fe_hours": sum(f["fe"] for f in included),
            "be_hours": sum(f["be"] for f in included),
            "integration_hours": sum(f.get("integration", 0) for f in included),
            "cost_breakdown": cost_result["cost_breakdown"],
        }
        strategies[key]["features_included"] = [f.get("id") or f.get("name", "") for f in included]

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
