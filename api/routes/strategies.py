from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import AnalysisState, Proposal, get_db
from models.schemas import StrategySelectRequest
from services.dependency_engine import build_feature_tree, calculate_totals
from services.impact_generator import generate_impact_notes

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
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id)
    row = await db.execute(stmt)
    state = row.scalar_one_or_none()
    if not state:
        raise HTTPException(status_code=404, detail="Analysis not found")

    strategy_key = proposal.selected_strategy
    strategy = state.strategies.get(strategy_key, {})
    modules = state.modules or []

    # Extract feature_estimates from agent_messages
    feature_estimates: list[dict] = []
    for msg in (state.agent_messages or []):
        if msg.get("agent") == "estimator":
            feature_estimates = msg.get("result", {}).get("feature_estimates", [])
            break

    # Generate impact notes (LLM call)
    impact_notes = await generate_impact_notes(modules)

    # Build feature tree + totals
    feature_tree = build_feature_tree(modules, strategy, feature_estimates, impact_notes)
    totals = calculate_totals(feature_tree, strategy)

    # Save to proposal
    proposal.living_proposal_data = {
        "strategy_key": strategy_key,
        "strategy": strategy,
        "feature_tree": feature_tree,
        "totals": totals,
        "prototype_config": state.prototype_config,
        "confidence_scores": state.confidence_scores,
    }
    proposal.status = "ready"
    await db.commit()

    return {
        "slug": proposal.slug,
        "url": f"/p/{proposal.slug}",
    }
