from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import update, case, delete as sql_delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import (
    AnalysisState,
    AnalyticsEvent,
    DealSource,
    LeadReceipt,
    Prospect,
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

    # ── 4. Batch load analysis states for cost fallback + agent progress ─
    analysis_stmt = (
        select(
            AnalysisState.proposal_id,
            AnalysisState.strategies,
            AnalysisState.agent_messages,
        )
        .where(AnalysisState.proposal_id.in_(ids))
    )
    analysis_rows = await db.execute(analysis_stmt)
    analysis_map: dict[str, dict] = {}
    agent_msgs_map: dict[str, list] = {}
    for row in analysis_rows:
        analysis_map[row.proposal_id] = row.strategies or {}
        agent_msgs_map[row.proposal_id] = row.agent_messages or []

    # ── 5. Batch count deal sources ─────────────────────────
    source_stmt = (
        select(
            DealSource.proposal_id,
            func.count().label("source_count"),
        )
        .where(DealSource.proposal_id.in_(ids))
        .group_by(DealSource.proposal_id)
    )
    source_rows = await db.execute(source_stmt)
    source_map: dict[str, int] = {}
    for row in source_rows:
        source_map[row.proposal_id] = row.source_count or 0

    # ── 6. Merge into response ─────────────────────────────
    result = []
    for p in proposals:
        lpd = p.living_proposal_data or {}
        totals = lpd.get("totals", {})
        total_cost = totals.get("total_cost")
        timeline = totals.get("timeline_weeks")

        # Fallback for "analyzed" proposals: read from strategies
        if total_cost is None:
            strategies = analysis_map.get(p.id, {})
            strat_key = p.selected_strategy or "balanced"
            strat = strategies.get(strat_key) or strategies.get("balanced") or {}
            if not strat and strategies:
                strat = next(iter(strategies.values()), {})
            total_cost = strat.get("total_cost") if isinstance(strat, dict) else None
            timeline = timeline or (strat.get("timeline_weeks") if isinstance(strat, dict) else None)

        strategy = p.selected_strategy

        eng = analytics_map.get(p.id, {"views": 0, "toggles": 0})
        questions = disc_map.get(p.id, 0)

        # Build strategies summary (cost + timeline for each strategy)
        all_strategies = analysis_map.get(p.id, {})
        strategies_summary = {}
        for skey in ("conservative", "balanced", "aggressive"):
            s = all_strategies.get(skey)
            if isinstance(s, dict) and s.get("total_cost") is not None:
                strategies_summary[skey] = {
                    "total_cost": s.get("total_cost"),
                    "timeline_weeks": s.get("timeline_weeks"),
                }

        # Build agent progress from agent_messages
        msgs = agent_msgs_map.get(p.id, [])
        completed_agents: list[str] = []
        active_agent: str | None = None
        for msg in msgs:
            agent = msg.get("agent", "")
            event = msg.get("event", "")
            if event == "agent_complete" and agent not in completed_agents:
                completed_agents.append(agent)
            elif event == "agent_start":
                active_agent = agent

        # Count features from living proposal data
        feature_count = 0
        for mod in (lpd.get("feature_tree") or []):
            feature_count += len(mod.get("features", []))

        result.append(
            {
                "id": p.id,
                "slug": p.slug,
                "client_name": p.client_name or "Untitled",
                "project_name": getattr(p, "project_name", "") or "",
                "rfp_filename": p.rfp_filename or "",
                "status": p.status,
                "deal_stage": getattr(p, "deal_stage", None),
                "source_count": source_map.get(p.id, 0),
                "feature_count": feature_count,
                "selected_strategy": strategy,
                "total_cost": total_cost,
                "timeline_weeks": timeline,
                "strategies_summary": strategies_summary if strategies_summary else None,
                "agent_progress": {
                    "completed": completed_agents,
                    "active": active_agent,
                } if completed_agents or active_agent else None,
                "created_at": (p.created_at.isoformat() + "Z") if p.created_at else None,
                "shared_at": (p.shared_at.isoformat() + "Z") if p.shared_at else None,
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
        stmt = select(Proposal).where(Proposal.slug == proposal_id)
        row = await db.execute(stmt)
        proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    proposal.status = "shared"
    proposal.shared_at = utcnow()
    await db.commit()

    return {"status": "shared", "shared_at": proposal.shared_at.isoformat() + "Z"}


@router.delete("/api/proposals/cleanup")
async def cleanup_stale(db: AsyncSession = Depends(get_db)):
    """Remove stale draft/analyzing proposals older than 1 hour."""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=1)
    stale_statuses = ["draft", "parsing", "analyzing", "analyzed"]

    stmt = select(Proposal).where(
        Proposal.status.in_(stale_statuses),
        ~Proposal.id.in_(select(LeadReceipt.proposal_id)),
        ~Proposal.id.in_(select(DealSource.proposal_id)),
        Proposal.created_at < cutoff,
    )
    rows = await db.execute(stmt)
    stale = rows.scalars().all()

    deleted = 0
    for p in stale:
        await db.execute(sql_delete(AnalyticsEvent).where(AnalyticsEvent.proposal_id == p.id))
        await db.execute(sql_delete(Discussion).where(Discussion.proposal_id == p.id))
        await db.execute(sql_delete(AnalysisState).where(AnalysisState.proposal_id == p.id))
        await db.delete(p)
        deleted += 1

    await db.commit()
    return {"status": "ok", "deleted": deleted}


@router.delete("/api/proposals/{proposal_id}")
async def delete_proposal(
    proposal_id: str, db: AsyncSession = Depends(get_db)
):
    """Delete a proposal and all related records."""
    stmt = select(Proposal).where(Proposal.id == proposal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        stmt = select(Proposal).where(Proposal.slug == proposal_id)
        row = await db.execute(stmt)
        proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    pid = proposal.id
    await db.execute(update(Prospect).where(Prospect.deal_id == pid).values(
        status="dismissed", deal_id=None, version=Prospect.version + 1))
    await db.execute(sql_delete(LeadReceipt).where(LeadReceipt.proposal_id == pid))
    await db.execute(sql_delete(DealSource).where(DealSource.proposal_id == pid))
    await db.execute(sql_delete(AnalyticsEvent).where(AnalyticsEvent.proposal_id == pid))
    await db.execute(sql_delete(Discussion).where(Discussion.proposal_id == pid))
    await db.execute(sql_delete(AnalysisState).where(AnalysisState.proposal_id == pid))
    await db.delete(proposal)
    await db.commit()

    return {"status": "deleted", "id": pid}
