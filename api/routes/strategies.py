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
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id)
    row = await db.execute(stmt)
    state = row.scalar_one_or_none()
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
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id)
    row = await db.execute(stmt)
    state = row.scalar_one_or_none()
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
        elif msg.get("agent") == "estimator":
            estimator_result = msg.get("result", {})
            feature_estimates = estimator_result.get("feature_estimates", [])

    # Generate impact notes (LLM call)
    impact_notes = await generate_impact_notes(modules)

    # Build feature tree + totals + prototype screens
    feature_tree = build_feature_tree(modules, strategy, feature_estimates, impact_notes)
    totals = calculate_totals(feature_tree, strategy)
    prototype_screens = build_prototype_screens(feature_tree)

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

    # Save to proposal
    proposal.living_proposal_data = {
        "strategy_key": strategy_key,
        "strategy": strategy,
        "feature_tree": feature_tree,
        "totals": totals,
        "prototype_config": state.prototype_config,
        "prototype_screens": prototype_screens,
        "confidence_scores": state.confidence_scores,
        "win_probability": win_probability,
        "devils_advocate": devils_advocate,
        "evolution_trail": evolution_trail,
        "budget_scenarios": budget_scenarios,
        "key_factors": key_factors,
        "case_studies": case_studies,
    }
    proposal.status = "ready"
    await db.commit()

    return {
        "slug": proposal.slug,
        "url": f"/p/{proposal.slug}",
    }
