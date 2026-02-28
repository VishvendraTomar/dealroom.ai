from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import AnalysisState, Proposal, get_db
from models.schemas import StrategySelectRequest
from services.budget_analyzer import analyze_budget_compromises, generate_key_factors
from services.dependency_engine import build_feature_tree, calculate_totals, build_prototype_screens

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

    return {
        "strategies": state.strategies,
        "confidence_scores": state.confidence_scores,
        "modules": state.modules,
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

    # Extract results from agent_messages
    analyst_result: dict = {}
    architect_result: dict = {}
    estimator_result: dict = {}

    for msg in (state.agent_messages or []):
        agent = msg.get("agent")
        result = msg.get("result", {})
        if agent == "analyst":
            analyst_result = result
        elif agent == "architect":
            architect_result = result
        elif agent == "estimator":
            estimator_result = result

    # Use cached LLM outputs from AnalysisState (generated once during analysis)
    # This avoids redundant LLM calls and ensures consistency
    impact_notes = state.impact_notes or []
    case_studies = state.case_studies or []
    feature_estimates = state.feature_estimates or estimator_result.get("feature_estimates", [])

    # Build feature tree + totals + prototype screens
    feature_tree = build_feature_tree(modules, strategy, feature_estimates, impact_notes)
    totals = calculate_totals(feature_tree, strategy)
    prototype_screens = build_prototype_screens(feature_tree)

    # Generate budget compromise scenarios
    budget_scenarios = await analyze_budget_compromises(
        feature_tree=feature_tree,
        strategies=state.strategies,
        num_scenarios=3,
    )

    # Extract key factors
    key_factors = await generate_key_factors(
        analyst_result=analyst_result,
        architect_result=architect_result,
        estimator_result=estimator_result,
    )

    # Build executive summary (no LLM call — pure string builder)
    executive_summary = _build_executive_summary(
        analyst_result, architect_result, estimator_result, strategy, totals,
        client_name=proposal.client_name or "the client",
    )

    # Project understanding — from analyst results
    project_understanding = {
        "requirements_count": len(analyst_result.get("requirements", [])),
        "requirements_summary": analyst_result.get("requirements", [])[:8],
        "compliance_needs": analyst_result.get("compliance_needs", []),
        "risks": analyst_result.get("risks", []),
    }

    # Technical approach — from architect results
    technical_approach = {
        "tech_stack": architect_result.get("tech_stack", {}),
        "architecture_notes": architect_result.get("architecture_notes", []),
        "modules_overview": [
            {"name": m.get("name", ""), "description": m.get("description", "")}
            for m in modules
        ],
    }

    # Timeline phases — from estimator
    timeline_phases = estimator_result.get("phases", [])

    # Save to proposal
    proposal.living_proposal_data = {
        "strategy_key": strategy_key,
        "strategy": strategy,
        "feature_tree": feature_tree,
        "totals": totals,
        "prototype_config": state.prototype_config,
        "prototype_screens": prototype_screens,
        "confidence_scores": state.confidence_scores,
        "case_studies": case_studies,
        "budget_scenarios": budget_scenarios,
        "key_factors": key_factors,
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

    # Opening paragraph — project overview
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

    # Second paragraph — tech + team
    tech = architect_result.get("tech_stack", {})
    frontend = tech.get("frontend", "")
    backend = tech.get("backend", "")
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

    # Third paragraph — risks/compliance
    compliance = analyst_result.get("compliance_needs", [])
    risks = analyst_result.get("risks", [])
    high_risks = [r for r in risks if r.get("severity") == "high"]

    if compliance:
        standards = [c.get("standard", "") for c in compliance[:3] if c.get("standard")]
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
