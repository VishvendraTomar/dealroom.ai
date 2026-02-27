from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import AnalyticsEvent, Discussion, Proposal, get_db
from services.analytics_engine import generate_insights

router = APIRouter()


@router.get("/api/proposals/{proposal_id}/analytics")
async def get_analytics(proposal_id: str, db: AsyncSession = Depends(get_db)):
    """Get engagement analytics data."""

    # Verify proposal exists
    stmt = select(Proposal).where(Proposal.id == proposal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Fetch all analytics events
    evt_stmt = (
        select(AnalyticsEvent)
        .where(AnalyticsEvent.proposal_id == proposal_id)
        .order_by(AnalyticsEvent.created_at)
    )
    evt_rows = await db.execute(evt_stmt)
    events = evt_rows.scalars().all()

    # Aggregate metrics
    total_views = sum(1 for e in events if e.event_type == "page_view")
    toggle_events = [e for e in events if e.event_type == "toggle"]
    total_toggles = len(toggle_events)

    # Count discussions
    disc_count_stmt = (
        select(func.count())
        .select_from(Discussion)
        .where(Discussion.proposal_id == proposal_id)
        .where(Discussion.sender == "client")
    )
    disc_result = await db.execute(disc_count_stmt)
    total_questions = disc_result.scalar() or 0

    # Last viewed (most recent page_view event)
    last_view = None
    for e in reversed(events):
        if e.event_type == "page_view" and e.created_at:
            last_view = e.created_at.isoformat()
            break

    # Per-module engagement — aggregate toggle counts by module
    # We track which features were toggled; group by module from living_proposal_data
    module_engagement = {}
    lpd = proposal.living_proposal_data or {}
    feature_tree = lpd.get("feature_tree", [])

    # Build feature→module lookup
    feature_to_module = {}
    for mod in feature_tree:
        mod_name = mod.get("module_name", "Unknown")
        for feat in mod.get("features", []):
            feature_to_module[feat.get("feature_id", "")] = mod_name
        if mod_name not in module_engagement:
            module_engagement[mod_name] = {
                "module_name": mod_name,
                "toggle_count": 0,
                "views": 0,
                "time_seconds": 0,
            }

    # Count toggles per module
    for e in toggle_events:
        data = e.event_data or {}
        fid = data.get("feature_id", "")
        mod_name = feature_to_module.get(fid, "Other")
        if mod_name not in module_engagement:
            module_engagement[mod_name] = {
                "module_name": mod_name,
                "toggle_count": 0,
                "views": 0,
                "time_seconds": 0,
            }
        module_engagement[mod_name]["toggle_count"] += 1

    # Estimate time per module (distribute total time proportionally by toggle count)
    # For now, use a simple heuristic: more toggles = more time
    total_est_seconds = total_views * 180  # ~3 min per view
    total_toggle_weight = max(sum(m["toggle_count"] for m in module_engagement.values()), 1)
    for mod_data in module_engagement.values():
        weight = max(mod_data["toggle_count"], 1)
        mod_data["time_seconds"] = int(total_est_seconds * weight / (total_toggle_weight + len(module_engagement)))
        mod_data["views"] = max(1, mod_data["toggle_count"])

    # Sort by time (highest first)
    modules_sorted = sorted(
        module_engagement.values(),
        key=lambda m: m["time_seconds"],
        reverse=True,
    )

    # Toggle history with details
    toggle_history = []
    for e in reversed(toggle_events):  # Newest first
        data = e.event_data or {}
        fid = data.get("feature_id", "")
        enabled = data.get("enabled", True)

        # Find feature name and cost from feature_tree
        feature_name = fid
        cost_delta = 0
        for mod in feature_tree:
            for feat in mod.get("features", []):
                if feat.get("feature_id") == fid:
                    feature_name = feat.get("name", fid)
                    hours = feat.get("hours_frontend", 0) + feat.get("hours_backend", 0)
                    cost_delta = int(hours * 85)  # avg rate
                    break

        toggle_history.append({
            "timestamp": e.created_at.isoformat() if e.created_at else None,
            "feature_id": fid,
            "feature_name": feature_name,
            "enabled": enabled,
            "cost_delta": cost_delta,
        })

    total_time_seconds = total_est_seconds

    return {
        "proposal_id": proposal_id,
        "client_name": proposal.client_name or "Client",
        "slug": proposal.slug,
        "total_views": total_views,
        "total_time_seconds": total_time_seconds,
        "total_toggles": total_toggles,
        "total_questions": total_questions,
        "last_viewed": last_view,
        "module_engagement": modules_sorted,
        "toggle_history": toggle_history,
    }


@router.get("/api/proposals/{proposal_id}/insights")
async def get_insights(proposal_id: str, db: AsyncSession = Depends(get_db)):
    """Get AI-generated engagement insights."""

    # Verify proposal exists
    stmt = select(Proposal).where(Proposal.id == proposal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Fetch events
    evt_stmt = (
        select(AnalyticsEvent)
        .where(AnalyticsEvent.proposal_id == proposal_id)
        .order_by(AnalyticsEvent.created_at)
    )
    evt_rows = await db.execute(evt_stmt)
    events = [
        {
            "event_type": e.event_type,
            "event_data": e.event_data,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in evt_rows.scalars().all()
    ]

    insights = await generate_insights(proposal_id, events)
    return insights


@router.get("/api/proposals/{proposal_id}/export/pdf")
async def export_pdf(proposal_id: str):
    """Export proposal as PDF."""
    return {"status": "not_implemented"}
