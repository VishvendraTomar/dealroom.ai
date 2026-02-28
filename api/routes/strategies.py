import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import AnalysisState, Proposal, get_db
from models.schemas import StrategySelectRequest
from services.dependency_engine import build_feature_tree, build_prototype_screens, calculate_totals
from services.impact_generator import generate_impact_notes
from services.budget_analyzer import analyze_budget_compromises, generate_key_factors
from services.case_study_matcher import get_case_studies_for_proposal

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/api/session/{session_id}/strategies")
async def get_strategies(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get 3 strategies with confidence scores."""
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id).limit(1)
    row = await db.execute(stmt)
    state = row.scalars().first()
    if not state:
        raise HTTPException(status_code=404, detail="Analysis not found")

    # Extract innovation data from agent_messages
    win_probability = {}
    debate_history = []
    evolution_trail = []
    devils_advocate_result = {}
    for msg in (state.agent_messages or []):
        if msg.get("agent") == "_meta":
            if "win_probability" in msg:
                win_probability = msg["win_probability"]
            if "debate_history" in msg:
                debate_history = msg["debate_history"]
            if "evolution_trail" in msg:
                evolution_trail = msg["evolution_trail"]
        elif msg.get("agent") == "devils_advocate":
            devils_advocate_result = msg.get("result", {})

    return {
        "strategies": state.strategies,
        "confidence_scores": state.confidence_scores,
        "modules": state.modules,
        "win_probability": win_probability,
        "debate_history": debate_history,
        "evolution_trail": evolution_trail,
        "devils_advocate": devils_advocate_result,
    }


@router.post("/api/session/{session_id}/select-strategy")
async def select_strategy(
    session_id: str,
    body: StrategySelectRequest,
    db: AsyncSession = Depends(get_db),
):
    """Select a strategy for the proposal."""
    if body.strategy not in ("conservative", "balanced", "aggressive"):
        raise HTTPException(status_code=400, detail="Invalid strategy key")

    stmt = select(Proposal).where(Proposal.id == session_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Session not found")

    proposal.selected_strategy = body.strategy
    await db.commit()
    return {"status": "selected", "strategy": body.strategy}


@router.post("/api/session/{session_id}/generate-living")
async def generate_living(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Generate the Living Proposal from selected strategy."""
    # Load proposal
    stmt = select(Proposal).where(Proposal.id == session_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Session not found")
    if not proposal.selected_strategy:
        raise HTTPException(status_code=400, detail="No strategy selected")

    # Load analysis state
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id).limit(1)
    row = await db.execute(stmt)
    state = row.scalars().first()
    if not state:
        raise HTTPException(status_code=404, detail="Analysis not found")

    strategy_key = proposal.selected_strategy
    strategy = state.strategies.get(strategy_key, {})
    modules = state.modules or []

    # Extract agent results from agent_messages
    feature_estimates: list[dict] = []
    analyst_result: dict = {}
    architect_result: dict = {}
    estimator_result: dict = {}
    for msg in (state.agent_messages or []):
        if msg.get("agent") == "analyst":
            analyst_result = msg.get("result", {})
        elif msg.get("agent") == "architect":
            architect_result = msg.get("result", {})
            # Handle legacy "raw" results from before the parsing fix
            if "raw" in architect_result and "modules" not in architect_result:
                import json as _json
                try:
                    architect_result = _json.loads(architect_result["raw"])
                except Exception:
                    pass
        elif msg.get("agent") == "estimator":
            estimator_result = msg.get("result", {})
            feature_estimates = estimator_result.get("feature_estimates", [])
            # New estimator format uses flat "features" list instead of grouped "feature_estimates"
            if not feature_estimates and estimator_result.get("features"):
                from collections import defaultdict
                grouped = defaultdict(list)
                for f in estimator_result["features"]:
                    grouped[f.get("module", "Unknown")].append(f)
                feature_estimates = [
                    {"module_name": mod, "features": feats}
                    for mod, feats in grouped.items()
                ]

    # Generate impact notes (LLM call)
    impact_notes = await generate_impact_notes(modules)

    # Build feature tree + totals + prototype screens
    estimator_systems = estimator_result.get("systems", [])
    feature_tree = build_feature_tree(
        modules, strategy, feature_estimates, impact_notes,
        estimator_systems=estimator_systems,
    )
    totals = calculate_totals(feature_tree, strategy)

    # Safety fallback: if feature tree totals are $0 but strategy has costs, use strategy costs
    if totals["total_cost"] == 0 and strategy.get("total_cost", 0) > 0:
        totals["total_cost"] = strategy["total_cost"]
        totals["timeline_weeks"] = strategy.get("timeline_weeks", 0)
        totals["team_size"] = strategy.get("team_size", 0)
        totals["dev_hours"] = strategy.get("dev_hours", 0)
        totals["total_hours"] = strategy.get("total_hours", 0)

    # Pass architect's prototype_mapping props + project context for domain-specific screens
    architect_mapping = (state.prototype_config or {}).get("mapping", [])
    project_context = {
        "projectName": proposal.client_name or "",
        "clientName": proposal.client_name or "",
        "industry": getattr(proposal, "industry", "") or "",
    }
    prototype_screens = build_prototype_screens(
        feature_tree,
        prototype_mapping=architect_mapping,
        project_context=project_context,
    )

    # Extract innovation data
    win_probability = {}
    devils_advocate = {}
    evolution_trail = []
    for msg in (state.agent_messages or []):
        if msg.get("agent") == "_meta":
            if "win_probability" in msg:
                win_probability = msg["win_probability"]
            if "evolution_trail" in msg:
                evolution_trail = msg["evolution_trail"]
        elif msg.get("agent") == "devils_advocate":
            devils_advocate = msg.get("result", {})

    # Generate budget scenarios
    budget_scenarios = []
    try:
        budget_scenarios = await analyze_budget_compromises(
            feature_tree, state.strategies or {}
        )
    except Exception as e:
        logger.warning("Budget analysis failed (non-fatal): %s", e)

    # Generate key factors
    key_factors = []
    try:
        key_factors = await generate_key_factors(
            analyst_result, architect_result, estimator_result
        )
    except Exception as e:
        logger.warning("Key factors generation failed (non-fatal): %s", e)

    # Find relevant case studies
    case_studies = []
    try:
        case_studies = await get_case_studies_for_proposal(
            analyst_result, architect_result
        )
    except Exception as e:
        logger.warning("Case study matching failed (non-fatal): %s", e)

    # Build executive summary + section data
    executive_summary = _build_executive_summary(
        analyst_result, architect_result, estimator_result, strategy, totals,
        client_name=proposal.client_name or "the client",
    )

    project_understanding = {
        "requirements_count": len(analyst_result.get("requirements", [])),
        "requirements_summary": analyst_result.get("requirements", [])[:8],
        "compliance_needs": analyst_result.get("compliance_needs", []),
        "risks": analyst_result.get("risks", []),
    }

    technical_approach = {
        "tech_stack": architect_result.get("tech_stack", {}),
        "architecture_notes": architect_result.get("architecture_notes", []),
        "modules_overview": [
            {"name": m.get("name", ""), "description": m.get("description", "")}
            for m in modules
        ],
    }

    timeline_phases = estimator_result.get("phases", [])

    # Save to proposal
    proposal.living_proposal_data = {
        "strategy_key": strategy_key,
        "strategy": strategy,
        "feature_tree": feature_tree,
        "totals": totals,
        "prototype_config": {
            **(state.prototype_config or {}),
            "projectName": proposal.client_name or "",
            "clientName": proposal.client_name or "",
            "industry": getattr(proposal, "industry", "") or "",
        },
        "prototype_screens": prototype_screens,
        "confidence_scores": state.confidence_scores,
        "win_probability": win_probability,
        "devils_advocate": devils_advocate,
        "evolution_trail": evolution_trail,
        "budget_scenarios": budget_scenarios,
        "key_factors": key_factors,
        "case_studies": case_studies,
        "executive_summary": executive_summary,
        "project_understanding": project_understanding,
        "technical_approach": technical_approach,
        "timeline_phases": timeline_phases,
    }
    proposal.status = "ready"
    await db.commit()

    return {
        "slug": proposal.slug,
        "url": f"/p/{proposal.slug}",
    }


def _build_executive_summary(
    analyst_result: dict,
    architect_result: dict,
    estimator_result: dict,
    strategy: dict,
    totals: dict,
    client_name: str = "the client",
) -> str:
    """Build a professional executive summary from analysis results (no LLM call)."""
    parts: list[str] = []

    modules = architect_result.get("modules", [])
    requirements = analyst_result.get("requirements", [])
    module_count = len(modules)
    req_count = len(requirements)
    strategy_name = strategy.get("name", "Balanced")

    parts.append(
        f"This proposal outlines a comprehensive development plan for {client_name}, "
        f"encompassing {module_count} core modules and {req_count} identified requirements. "
        f"Based on our analysis, we recommend the {strategy_name} strategy, delivering a "
        f"production-ready solution within {totals.get('timeline_weeks', 0)} weeks "
        f"at an estimated investment of ${totals.get('total_cost', 0):,}."
    )

    tech = architect_result.get("tech_stack", {})

    def _tech_label(val):
        if isinstance(val, dict):
            return val.get("framework", val.get("primary", val.get("cloud", "")))
        return str(val) if val else ""

    frontend = _tech_label(tech.get("frontend", ""))
    backend = _tech_label(tech.get("backend", ""))
    team_size = totals.get("team_size", 0)
    dev_hours = totals.get("dev_hours", 0)

    tech_parts = [t for t in [frontend, backend] if t]
    tech_str = " and ".join(tech_parts) if tech_parts else "modern technologies"

    parts.append(
        f"The solution leverages {tech_str}, supported by a dedicated team of "
        f"{team_size} specialists contributing approximately {dev_hours:,} development hours. "
        f"Our phased delivery approach ensures early validation of core functionality "
        f"while maintaining flexibility for scope adjustments."
    )

    compliance = analyst_result.get("compliance_needs", [])
    risks = analyst_result.get("risks", [])
    high_risks = [r for r in risks if isinstance(r, dict) and r.get("severity") == "high"]

    if compliance:
        standards = []
        for c in compliance[:3]:
            if isinstance(c, dict):
                s = c.get("standard", "")
                if s:
                    standards.append(s)
            elif isinstance(c, str) and c:
                standards.append(c)
        if standards:
            parts.append(
                f"Key compliance considerations include {', '.join(standards)}. "
            )

    if high_risks:
        risk_descs = [r.get("description", "")[:80] for r in high_risks[:2]]
        risk_text = "; ".join(risk_descs)
        parts[-1] = parts[-1] + (
            f"We have identified {len(high_risks)} high-priority risk(s) — {risk_text} — "
            f"and incorporated mitigation strategies into our approach."
        )
    elif not compliance:
        parts.append(
            "Our analysis indicates a manageable risk profile, with mitigation "
            "strategies incorporated for all identified concerns."
        )

    return "\n\n".join(parts)
