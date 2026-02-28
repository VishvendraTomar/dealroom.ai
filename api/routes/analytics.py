from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import AnalyticsEvent, Discussion, Proposal, get_db
from services.analytics_engine import generate_insights

router = APIRouter()


@router.get("/api/proposals/{proposal_id}/analytics")
async def get_analytics(proposal_id: str, db: AsyncSession = Depends(get_db)):
    """Get engagement analytics data."""

    # Verify proposal exists — try by id first, then by slug
    stmt = select(Proposal).where(Proposal.id == proposal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        stmt = select(Proposal).where(Proposal.slug == proposal_id)
        row = await db.execute(stmt)
        proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    proposal_id = proposal.id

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
    section_events = [e for e in events if e.event_type == "section_view"]
    page_exit_events = [e for e in events if e.event_type == "page_exit"]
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
            last_view = e.created_at.isoformat() + "Z"
            break

    # ── Per-module engagement ─────────────────────────────
    lpd = proposal.living_proposal_data or {}
    feature_tree = lpd.get("feature_tree", [])

    # Build feature→module lookup + initialize modules
    feature_to_module: dict[str, str] = {}
    module_engagement: dict[str, dict] = {}
    for mod in feature_tree:
        mod_name = mod.get("module_name", "Unknown")
        mod_id = mod.get("module_id", mod_name)
        for feat in mod.get("features", []):
            feature_to_module[feat.get("feature_id", "")] = mod_name
        module_engagement[mod_name] = {
            "module_name": mod_name,
            "module_id": mod_id,
            "toggle_count": 0,
            "views": 0,
            "time_seconds": 0,
        }

    # Real section_view durations (from frontend IntersectionObserver)
    for e in section_events:
        data = e.event_data or {}
        mod_name = data.get("module_name", "")
        duration = data.get("duration_seconds", 0)
        if mod_name in module_engagement:
            module_engagement[mod_name]["time_seconds"] += int(duration)
            module_engagement[mod_name]["views"] += 1

    # Count toggles per module
    for e in toggle_events:
        data = e.event_data or {}
        fid = data.get("feature_id", "")
        mod_name = feature_to_module.get(fid, "Other")
        if mod_name not in module_engagement:
            module_engagement[mod_name] = {
                "module_name": mod_name,
                "module_id": mod_name,
                "toggle_count": 0,
                "views": 0,
                "time_seconds": 0,
            }
        module_engagement[mod_name]["toggle_count"] += 1

    # If no section_view events yet, fall back to heuristic
    has_real_timing = any(m["time_seconds"] > 0 for m in module_engagement.values())
    if not has_real_timing and total_views > 0:
        total_est_seconds = total_views * 180  # ~3 min per view
        total_weight = max(
            sum(max(m["toggle_count"], 1) for m in module_engagement.values()), 1
        )
        for mod_data in module_engagement.values():
            weight = max(mod_data["toggle_count"], 1)
            mod_data["time_seconds"] = int(total_est_seconds * weight / total_weight)
            mod_data["views"] = max(1, mod_data["toggle_count"])

    # Sort by time (highest first)
    modules_sorted = sorted(
        module_engagement.values(),
        key=lambda m: m["time_seconds"],
        reverse=True,
    )

    # ── Total time from real page_exit events, else heuristic ──
    total_time_seconds = sum(
        (e.event_data or {}).get("time_on_page_seconds", 0)
        for e in page_exit_events
    )
    if total_time_seconds == 0:
        total_time_seconds = sum(m["time_seconds"] for m in modules_sorted)
    if total_time_seconds == 0:
        total_time_seconds = total_views * 180

    # ── Toggle history with details ───────────────────────
    toggle_history = []
    for e in reversed(toggle_events):  # Newest first
        data = e.event_data or {}
        fid = data.get("feature_id", "")
        enabled = data.get("enabled", True)

        # Prefer pre-logged data, fall back to feature_tree lookup
        feature_name = data.get("feature_name", "")
        cost_delta = data.get("cost_delta", 0)

        if not feature_name or not cost_delta:
            for mod in feature_tree:
                for feat in mod.get("features", []):
                    if feat.get("feature_id") == fid:
                        if not feature_name:
                            feature_name = feat.get("name", fid)
                        if not cost_delta:
                            from services.knowledge_loader import get_pricing
                            _rate = get_pricing()["hourly_rates"]["backend"]
                            cost_delta = int(
                                (feat.get("hours_frontend", 0) + feat.get("hours_backend", 0)) * _rate
                            )
                        break

        toggle_history.append({
            "timestamp": (e.created_at.isoformat() + "Z") if e.created_at else None,
            "feature_id": fid,
            "feature_name": feature_name or fid,
            "enabled": enabled,
            "cost_delta": cost_delta,
        })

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

    # Verify proposal exists — try by id first, then by slug
    stmt = select(Proposal).where(Proposal.id == proposal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        stmt = select(Proposal).where(Proposal.slug == proposal_id)
        row = await db.execute(stmt)
        proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    proposal_id = proposal.id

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
            "created_at": (e.created_at.isoformat() + "Z") if e.created_at else None,
        }
        for e in evt_rows.scalars().all()
    ]

    insights = await generate_insights(proposal_id, events)
    return insights


@router.get("/api/proposals/{proposal_id}/export/pdf")
async def export_pdf(proposal_id: str):
    """Export proposal as PDF."""
    return {"status": "not_implemented"}
