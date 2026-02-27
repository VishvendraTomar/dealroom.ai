from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from models.database import AnalyticsEvent, Discussion, Proposal, get_db
from models.schemas import DiscussionRequest, ToggleRequest
from services.dependency_engine import toggle_feature as dep_toggle_feature, calculate_totals
from services.discussion_ai import respond_to_question

router = APIRouter()


@router.get("/api/p/{slug}")
async def get_proposal(slug: str, db: AsyncSession = Depends(get_db)):
    """Get full Living Proposal data."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    if not proposal.living_proposal_data:
        raise HTTPException(status_code=404, detail="Living proposal not generated yet")

    # Load discussions
    disc_stmt = (
        select(Discussion)
        .where(Discussion.proposal_id == proposal.id)
        .order_by(Discussion.created_at)
    )
    disc_rows = await db.execute(disc_stmt)
    discussions = [
        {
            "sender": d.sender,
            "message": d.message,
            "ai_response": d.ai_response,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in disc_rows.scalars().all()
    ]

    # Log page view
    db.add(AnalyticsEvent(
        proposal_id=proposal.id,
        event_type="page_view",
        event_data={},
    ))
    await db.commit()

    lpd = proposal.living_proposal_data
    return {
        "client_name": proposal.client_name or "Client",
        "slug": proposal.slug,
        "strategy_key": lpd.get("strategy_key", ""),
        "strategy": lpd.get("strategy", {}),
        "feature_tree": lpd.get("feature_tree", []),
        "totals": lpd.get("totals", {}),
        "prototype_config": lpd.get("prototype_config", {}),
        "prototype_screens": lpd.get("prototype_screens", []),
        "confidence_scores": lpd.get("confidence_scores", {}),
        "discussions": discussions,
    }


@router.post("/api/p/{slug}/toggle")
async def toggle_feature(
    slug: str,
    body: ToggleRequest,
    db: AsyncSession = Depends(get_db),
):
    """Toggle a feature on/off and recalculate costs."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal or not proposal.living_proposal_data:
        raise HTTPException(status_code=404, detail="Proposal not found")

    lpd = proposal.living_proposal_data

    # Toggle and recalculate
    result = await dep_toggle_feature(body.feature_id, body.enabled, lpd)

    # Update stored data
    lpd["feature_tree"] = result["feature_tree"]
    lpd["totals"] = result["totals"]
    lpd["prototype_screens"] = result.get("prototype_screens", [])
    proposal.living_proposal_data = lpd
    flag_modified(proposal, "living_proposal_data")

    # Find impact note for the toggled feature
    impact_note = ""
    for mod in result["feature_tree"]:
        for feat in mod.get("features", []):
            if feat.get("feature_id") == body.feature_id:
                if body.enabled:
                    impact_note = feat.get("impact_if_added", "")
                else:
                    impact_note = feat.get("impact_if_removed", "")
                break

    # Log analytics event
    db.add(AnalyticsEvent(
        proposal_id=proposal.id,
        event_type="toggle",
        event_data={"feature_id": body.feature_id, "enabled": body.enabled},
    ))
    await db.commit()

    return {
        "totals": result["totals"],
        "feature_tree": result["feature_tree"],
        "impact_note": impact_note,
        "prototype_screens": result.get("prototype_screens", []),
    }


@router.post("/api/p/{slug}/discuss")
async def discuss(
    slug: str,
    body: DiscussionRequest,
    db: AsyncSession = Depends(get_db),
):
    """Client asks AI a question about the proposal."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal or not proposal.living_proposal_data:
        raise HTTPException(status_code=404, detail="Proposal not found")

    lpd = proposal.living_proposal_data
    proposal_context = {
        "client_name": proposal.client_name or "Client",
        "strategy": lpd.get("strategy", {}),
        "feature_tree": lpd.get("feature_tree", []),
        "totals": lpd.get("totals", {}),
    }

    ai_response = await respond_to_question(body.message, proposal_context)

    # Save discussion
    db.add(Discussion(
        proposal_id=proposal.id,
        sender="client",
        message=body.message,
        ai_response=ai_response,
    ))

    # Log analytics event
    db.add(AnalyticsEvent(
        proposal_id=proposal.id,
        event_type="discussion",
        event_data={"message_preview": body.message[:100]},
    ))
    await db.commit()

    return {"sender": "ai", "message": ai_response}


@router.get("/api/p/{slug}/prototype")
async def get_prototype(slug: str, db: AsyncSession = Depends(get_db)):
    """Get prototype configuration."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal or not proposal.living_proposal_data:
        raise HTTPException(status_code=404, detail="Proposal not found")

    return {
        "prototype_config": proposal.living_proposal_data.get("prototype_config", {}),
    }
