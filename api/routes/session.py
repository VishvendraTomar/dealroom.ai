import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from models.database import AnalysisState, Proposal, get_db
from models.schemas import InterventionRequest
from services.agents.orchestrator import (
    add_intervention,
    get_events,
    is_running,
    run_analysis,
)

router = APIRouter()


@router.post("/api/session/{session_id}/start-analysis")
async def start_analysis(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Start the 3-agent analysis pipeline in the background."""
    stmt = select(Proposal).where(Proposal.id == session_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Session not found")

    # Check if analysis is already complete
    if proposal.status in ("analyzed", "ready"):
        return {"status": "already_analyzed", "session_id": session_id}

    if is_running(session_id):
        return {"status": "already_running"}

    # Fire off the analysis pipeline
    asyncio.create_task(run_analysis(session_id))

    return {"status": "started", "session_id": session_id}


@router.get("/api/session/{session_id}/stream")
async def stream_analysis(session_id: str, request: Request):
    """SSE endpoint — streams agent debate events with event IDs for reconnect."""

    # Resume from Last-Event-ID if the browser auto-reconnected
    last_id = request.headers.get("last-event-id")
    resume_from = int(last_id) + 1 if last_id and last_id.isdigit() else 0

    async def event_generator():
        sent = resume_from
        max_empty_ticks = 600  # 60 seconds timeout
        empty_ticks = 0

        while True:
            events = get_events(session_id)

            while sent < len(events):
                evt = events[sent]
                yield {"id": str(sent), "data": json.dumps(evt)}
                sent += 1
                empty_ticks = 0

                # Terminal events
                if evt.get("event") in ("phase_complete", "error"):
                    return

            # If pipeline is no longer running and we've sent everything, stop
            if not is_running(session_id) and sent >= len(events) and sent > 0:
                # Ensure client always gets phase_complete before we close
                last_evt = events[-1] if events else {}
                if last_evt.get("event") not in ("phase_complete", "error"):
                    yield {
                        "id": str(sent),
                        "data": json.dumps({"event": "phase_complete", "phase": "war_room"}),
                    }
                return

            empty_ticks += 1
            if empty_ticks >= max_empty_ticks:
                yield {"id": str(sent), "data": json.dumps({"event": "error", "message": "Timeout"})}
                return

            await asyncio.sleep(0.1)

    return EventSourceResponse(event_generator())


@router.post("/api/session/{session_id}/intervene")
async def intervene(session_id: str, body: InterventionRequest):
    """Submit a preset intervention to inject into the agent context."""
    add_intervention(session_id, {"type": body.type, "value": body.value})
    return {"status": "intervention_received", "value": body.value}


@router.post("/api/session/{session_id}/ask-back")
async def ask_back(session_id: str):
    """Answer an agent's ambiguity question."""
    return {"status": "not_implemented"}


@router.get("/api/session/{session_id}/intel")
async def get_intel(session_id: str):
    """Get client intelligence brief."""
    return {"status": "not_implemented"}


@router.get("/api/session/{session_id}/state")
async def get_state(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Return the current analysis state."""
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id)
    row = await db.execute(stmt)
    state = row.scalar_one_or_none()
    if not state:
        return {"status": "no_analysis"}
    return {
        "requirements": state.requirements,
        "tech_stack": state.tech_stack,
        "modules": state.modules,
        "strategies": state.strategies,
        "risks": state.risks,
        "confidence_scores": state.confidence_scores,
        "prototype_config": state.prototype_config,
        "agent_messages": state.agent_messages,
    }


@router.get("/api/session/{session_id}/analysis-summary")
async def get_analysis_summary(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get a summary of completed analysis for display without re-running agents."""
    # Check proposal status
    stmt = select(Proposal).where(Proposal.id == session_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Session not found")

    if proposal.status not in ("analyzed", "ready"):
        return {"status": "not_analyzed", "proposal_status": proposal.status}

    # Get analysis state
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id)
    row = await db.execute(stmt)
    state = row.scalar_one_or_none()
    if not state:
        return {"status": "no_analysis_state"}

    # Reconstruct display events from saved agent_messages
    events = []
    agent_order = ["analyst", "architect", "estimator"]
    status_labels = {
        "analyst": "Analyzing...",
        "architect": "Designing solution...",
        "estimator": "Calculating estimates...",
    }

    for agent_data in (state.agent_messages or []):
        agent = agent_data.get("agent", "")
        result = agent_data.get("result", {})
        insight_text = agent_data.get("insight_text", "")

        if agent not in agent_order:
            continue

        # Agent start
        events.append({
            "event": "agent_start",
            "agent": agent,
            "status": status_labels.get(agent, "Processing..."),
        })

        # Emit stored insight text (single block, same as live stream)
        if insight_text:
            events.append({
                "event": "agent_insight",
                "agent": agent,
                "text": insight_text,
            })
        else:
            # Fallback: reconstruct from result for old data without insight_text
            events.append({
                "event": "agent_insight",
                "agent": agent,
                "text": _fallback_insight(agent, result),
            })

        # Emit risk flags separately (analyst only)
        if agent == "analyst":
            risks = result.get("risks", [])
            for risk in risks[:3]:
                events.append({
                    "event": "agent_flag",
                    "agent": agent,
                    "type": "risk",
                    "severity": risk.get("severity", "medium"),
                    "message": risk.get("description", str(risk)),
                })

        # Agent done
        events.append({
            "event": "agent_done",
            "agent": agent,
            "status": "Complete",
            "result": result,
        })

    # Add confidence scores
    if state.confidence_scores:
        events.append({
            "event": "confidence_update",
            "scores": state.confidence_scores,
        })

    # Phase complete
    events.append({"event": "phase_complete", "phase": "war_room"})

    return {
        "status": "analyzed",
        "events": events,
        "confidence_scores": state.confidence_scores or {},
        "strategies": state.strategies or {},
    }


def _fallback_insight(agent: str, result: dict) -> str:
    """Generate a fallback insight block from raw result when insight_text is missing."""
    if agent == "analyst":
        reqs = result.get("requirements", [])
        bullets = []
        if reqs:
            bullets.append(f"Extracted {len(reqs)} requirements across multiple categories")
        compliance = result.get("compliance_needs", [])
        if compliance:
            bullets.append(f"Compliance: {', '.join(str(c) for c in compliance[:3])}")
        lines = ["Requirements Analysis"] + [f"- {b}" for b in bullets]
        return "\n".join(lines)
    elif agent == "architect":
        tech = result.get("tech_stack", {})
        modules = result.get("modules", [])
        bullets = []
        if tech:
            bullets.append(f"Tech stack: {tech.get('frontend', 'N/A')} + {tech.get('backend', 'N/A')}")
        if modules:
            bullets.append(f"Designed {len(modules)} modules")
        lines = ["Solution Architecture"] + [f"- {b}" for b in bullets]
        return "\n".join(lines)
    elif agent == "estimator":
        strategies = result.get("strategies", {})
        bullets = []
        balanced = strategies.get("balanced", {})
        if balanced:
            cost = balanced.get("total_cost", 0)
            cost_str = f"${cost:,}" if isinstance(cost, (int, float)) else str(cost)
            bullets.append(f"Balanced: {cost_str} over {balanced.get('timeline_weeks', '?')} weeks")
        lines = ["Cost Estimation"] + [f"- {b}" for b in bullets]
        return "\n".join(lines)
    return ""
