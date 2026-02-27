from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import (
    AnalyticsEvent,
    Discussion,
    Proposal,
    get_db,
    utcnow,
)

router = APIRouter()


@router.get("/api/proposals")
async def list_proposals(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort: str = Query("newest"),
    db: AsyncSession = Depends(get_db),
):
    """List all proposals with engagement summaries."""

    # ── 1. Fetch proposals with filters ────────────────────
    stmt = select(Proposal)

    if status:
        if status == "analyzing":
            stmt = stmt.where(Proposal.status.in_(["parsing", "analyzed"]))
        else:
            stmt = stmt.where(Proposal.status == status)

    if search:
        like = f"%{search}%"
        stmt = stmt.where(
            Proposal.client_name.ilike(like) | Proposal.rfp_filename.ilike(like)
        )

    if sort == "oldest":
        stmt = stmt.order_by(Proposal.created_at.asc())
    else:
        stmt = stmt.order_by(Proposal.created_at.desc())

    rows = await db.execute(stmt)
    proposals = rows.scalars().all()

    if not proposals:
        return {"proposals": []}

    ids = [p.id for p in proposals]

    # ── 2. Batch aggregate analytics ───────────────────────
    analytics_stmt = (
        select(
            AnalyticsEvent.proposal_id,
            func.sum(
                case((AnalyticsEvent.event_type == "page_view", 1), else_=0)
            ).label("views"),
            func.sum(
                case((AnalyticsEvent.event_type == "toggle", 1), else_=0)
            ).label("toggles"),
        )
        .where(AnalyticsEvent.proposal_id.in_(ids))
        .group_by(AnalyticsEvent.proposal_id)
    )
    analytics_rows = await db.execute(analytics_stmt)
    analytics_map: dict[str, dict] = {}
    for row in analytics_rows:
        analytics_map[row.proposal_id] = {
            "views": row.views or 0,
            "toggles": row.toggles or 0,
        }

    # ── 3. Batch count client discussions ──────────────────
    disc_stmt = (
        select(
            Discussion.proposal_id,
            func.count().label("questions"),
        )
        .where(Discussion.proposal_id.in_(ids))
        .where(Discussion.sender == "client")
        .group_by(Discussion.proposal_id)
    )
    disc_rows = await db.execute(disc_stmt)
    disc_map: dict[str, int] = {}
    for row in disc_rows:
        disc_map[row.proposal_id] = row.questions or 0

    # ── 4. Merge into response ─────────────────────────────
    result = []
    for p in proposals:
        lpd = p.living_proposal_data or {}
        total_cost = lpd.get("total_cost") or lpd.get("totalCost")
        timeline = lpd.get("timeline_weeks") or lpd.get("timelineWeeks")
        strategy = p.selected_strategy

        eng = analytics_map.get(p.id, {"views": 0, "toggles": 0})
        questions = disc_map.get(p.id, 0)

        result.append(
            {
                "id": p.id,
                "slug": p.slug,
                "client_name": p.client_name or "Untitled",
                "rfp_filename": p.rfp_filename or "",
                "status": p.status,
                "selected_strategy": strategy,
                "total_cost": total_cost,
                "timeline_weeks": timeline,
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "shared_at": p.shared_at.isoformat() if p.shared_at else None,
                "engagement": {
                    "views": eng["views"],
                    "toggles": eng["toggles"],
                    "questions": questions,
                },
            }
        )

    return {"proposals": result}


@router.post("/api/proposals/{proposal_id}/share")
async def share_proposal(
    proposal_id: str, db: AsyncSession = Depends(get_db)
):
    """Mark a proposal as shared."""
    stmt = select(Proposal).where(Proposal.id == proposal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    proposal.status = "shared"
    proposal.shared_at = utcnow()
    await db.commit()

    return {"status": "shared", "shared_at": proposal.shared_at.isoformat()}
