from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from models.database import AnalysisState, AnalyticsEvent, Discussion, Proposal, get_db
from models.schemas import ApplyScenarioRequest, DiscussionRequest, ToggleRequest, TrackEventRequest
from routes.websocket import broadcast_to_team
from services.dependency_engine import toggle_feature as dep_toggle_feature, calculate_totals, build_prototype_screens
from services.discussion_ai import respond_to_question

router = APIRouter()


def _resolve_proposal(proposal, require_lpd=True):
    """Shared check: proposal exists and has living_proposal_data."""
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    if require_lpd and not proposal.living_proposal_data:
        raise HTTPException(status_code=404, detail="Living proposal not generated yet")


@router.get("/api/p/{slug}")
async def get_proposal(
    slug: str,
    db: AsyncSession = Depends(get_db),
):
    """Get full Living Proposal data."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    _resolve_proposal(proposal)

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
            "created_at": (d.created_at.isoformat() + "Z") if d.created_at else None,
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

    # Backfill new section fields for proposals generated before the redesign
    executive_summary = lpd.get("executive_summary", "")
    project_understanding = lpd.get("project_understanding", {})
    technical_approach = lpd.get("technical_approach", {})
    timeline_phases = lpd.get("timeline_phases", [])

    if not executive_summary or not project_understanding:
        # Load AnalysisState and extract agent results
        as_stmt = select(AnalysisState).where(AnalysisState.proposal_id == proposal.id)
        as_row = await db.execute(as_stmt)
        analysis = as_row.scalar_one_or_none()

        if analysis:
            analyst_result: dict = {}
            architect_result: dict = {}
            estimator_result: dict = {}
            for msg in (analysis.agent_messages or []):
                agent = msg.get("agent")
                result = msg.get("result", {})
                if agent == "analyst":
                    analyst_result = result
                elif agent == "architect":
                    architect_result = result
                elif agent == "estimator":
                    estimator_result = result

            if not project_understanding and analyst_result:
                project_understanding = {
                    "requirements_count": len(analyst_result.get("requirements", [])),
                    "requirements_summary": analyst_result.get("requirements", [])[:8],
                    "compliance_needs": analyst_result.get("compliance_needs", []),
                    "risks": analyst_result.get("risks", []),
                }

            if not technical_approach and architect_result:
                modules = architect_result.get("modules", analysis.modules or [])
                technical_approach = {
                    "tech_stack": architect_result.get("tech_stack", {}),
                    "architecture_notes": architect_result.get("architecture_notes", ""),
                    "modules_overview": [
                        {"name": m.get("name", ""), "description": m.get("description", "")}
                        for m in modules
                    ],
                }

            if not timeline_phases and estimator_result:
                timeline_phases = estimator_result.get("phases", [])

            if not executive_summary:
                from routes.strategies import _build_executive_summary
                strategy = lpd.get("strategy", {})
                totals = lpd.get("totals", {})
                executive_summary = _build_executive_summary(
                    analyst_result, architect_result, estimator_result,
                    strategy, totals,
                    client_name=proposal.client_name or "the client",
                )

    return {
        "client_name": proposal.client_name or "Client",
        "slug": proposal.slug,
        "proposal_id": proposal.id,
        "strategy_key": lpd.get("strategy_key", ""),
        "strategy": lpd.get("strategy", {}),
        "feature_tree": lpd.get("feature_tree", []),
        "totals": lpd.get("totals", {}),
        "prototype_config": lpd.get("prototype_config", {}),
        "prototype_screens": lpd.get("prototype_screens", []),
        "confidence_scores": lpd.get("confidence_scores", {}),
        "win_probability": lpd.get("win_probability", {}),
        "devils_advocate": lpd.get("devils_advocate", {}),
        "case_studies": lpd.get("case_studies", []),
        "budget_scenarios": lpd.get("budget_scenarios", []),
        "key_factors": lpd.get("key_factors", []),
        "executive_summary": executive_summary,
        "project_understanding": project_understanding,
        "technical_approach": technical_approach,
        "timeline_phases": timeline_phases,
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
    _resolve_proposal(proposal)

    lpd = proposal.living_proposal_data

    # Snapshot old cost
    old_cost = lpd.get("totals", {}).get("total_cost", 0)

    # Toggle and recalculate (pass architect mapping + project context for domain-specific screens)
    arch_mapping = lpd.get("prototype_config", {}).get("mapping", [])
    proj_ctx = {
        "projectName": proposal.client_name or "",
        "clientName": proposal.client_name or "",
        "industry": getattr(proposal, "industry", "") or "",
    }
    result = await dep_toggle_feature(
        body.feature_id, body.enabled, lpd,
        prototype_mapping=arch_mapping, project_context=proj_ctx,
    )

    # Update stored data
    lpd["feature_tree"] = result["feature_tree"]
    lpd["totals"] = result["totals"]
    lpd["prototype_screens"] = result.get("prototype_screens", [])
    proposal.living_proposal_data = lpd
    flag_modified(proposal, "living_proposal_data")

    new_cost = result["totals"].get("total_cost", 0)

    # Find feature name and impact note
    from services.knowledge_loader import get_pricing
    pricing_data = get_pricing()
    dev_rate = pricing_data["hourly_rates"]["backend"]  # $20/hr

    impact_note = ""
    feature_name = body.feature_id
    feature_cost = 0
    for mod in result["feature_tree"]:
        for feat in mod.get("features", []):
            if feat.get("feature_id") == body.feature_id:
                feature_name = feat.get("name", body.feature_id)
                fe_hours = feat.get("hours_frontend", 0)
                be_hours = feat.get("hours_backend", 0)
                feature_cost = int((fe_hours + be_hours) * dev_rate)
                if body.enabled:
                    impact_note = feat.get("impact_if_added", "")
                else:
                    impact_note = feat.get("impact_if_removed", "")
                break

    # Log analytics event with full context
    db.add(AnalyticsEvent(
        proposal_id=proposal.id,
        event_type="toggle",
        event_data={
            "feature_id": body.feature_id,
            "feature_name": feature_name,
            "enabled": body.enabled,
            "cost_delta": feature_cost,
            "old_total": old_cost,
            "new_total": new_cost,
        },
    ))
    await db.commit()

    # Broadcast to presales team via WebSocket
    cost_sign = "+" if body.enabled else "-"
    await broadcast_to_team(slug, {
        "event": "toggle",
        "feature_id": body.feature_id,
        "feature_name": feature_name,
        "enabled": body.enabled,
        "cost_impact": f"{cost_sign}${feature_cost:,}",
        "new_total": f"${new_cost:,}",
    })

    return {
        "totals": result["totals"],
        "feature_tree": result["feature_tree"],
        "impact_note": impact_note,
        "prototype_screens": result.get("prototype_screens", []),
    }


@router.post("/api/p/{slug}/apply-scenario")
async def apply_scenario(
    slug: str,
    body: ApplyScenarioRequest,
    db: AsyncSession = Depends(get_db),
):
    """Apply a budget scenario by disabling the specified features."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    _resolve_proposal(proposal)

    lpd = proposal.living_proposal_data
    feature_tree = lpd.get("feature_tree", [])
    disabled_ids = set(body.disabled_feature_ids)

    applied_count = 0
    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("feature_id") in disabled_ids and not feat.get("locked", False):
                feat["enabled"] = False
                applied_count += 1

    # Recalculate totals and prototype screens
    strategy = lpd.get("strategy", {})
    totals = calculate_totals(feature_tree, strategy)
    arch_mapping = lpd.get("prototype_config", {}).get("mapping", [])
    project_ctx = {
        "projectName": proposal.client_name or "",
        "clientName": proposal.client_name or "",
        "industry": getattr(proposal, "industry", "") or "",
    }
    prototype_screens = build_prototype_screens(
        feature_tree, prototype_mapping=arch_mapping, project_context=project_ctx,
    )

    lpd["feature_tree"] = feature_tree
    lpd["totals"] = totals
    lpd["prototype_screens"] = prototype_screens
    proposal.living_proposal_data = lpd
    flag_modified(proposal, "living_proposal_data")

    # Log analytics event
    db.add(AnalyticsEvent(
        proposal_id=proposal.id,
        event_type="scenario_applied",
        event_data={
            "disabled_feature_ids": body.disabled_feature_ids,
            "applied_count": applied_count,
            "new_total": totals.get("total_cost", 0),
        },
    ))
    await db.commit()

    return {
        "totals": totals,
        "feature_tree": feature_tree,
        "prototype_screens": prototype_screens,
        "applied_count": applied_count,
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
    _resolve_proposal(proposal)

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

    # Broadcast question + AI answer to presales team
    await broadcast_to_team(slug, {
        "event": "question",
        "message": body.message,
        "ai_response": ai_response,
    })

    return {"sender": "ai", "message": ai_response}


@router.post("/api/p/{slug}/track")
async def track_event(
    slug: str,
    body: TrackEventRequest,
    db: AsyncSession = Depends(get_db),
):
    """Log a client-side analytics event (section_view, page_exit, etc.)."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Whitelist allowed event types from frontend
    allowed = {"section_view", "page_exit", "prototype_interaction", "scenario_applied"}
    if body.event_type not in allowed:
        raise HTTPException(status_code=400, detail=f"Unknown event type: {body.event_type}")

    db.add(AnalyticsEvent(
        proposal_id=proposal.id,
        event_type=body.event_type,
        event_data=body.event_data,
    ))
    await db.commit()

    return {"ok": True}


@router.get("/api/p/{slug}/prototype")
async def get_prototype(slug: str, db: AsyncSession = Depends(get_db)):
    """Get prototype configuration."""
    stmt = select(Proposal).where(Proposal.slug == slug)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    _resolve_proposal(proposal)

    return {
        "prototype_config": proposal.living_proposal_data.get("prototype_config", {}),
    }
