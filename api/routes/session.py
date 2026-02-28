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
        max_empty_ticks = 3000  # 300 seconds timeout (5 agents + debates)
        empty_ticks = 0

        # Handle reconnect to an already-finished pipeline
        if resume_from > 0 and not is_running(session_id):
            events = get_events(session_id)
            if resume_from >= len(events):
                # Re-send the terminal event so the client closes cleanly
                terminal = {"event": "phase_complete", "phase": "war_room"}
                for e in reversed(events):
                    if e.get("event") in ("phase_complete", "error"):
                        terminal = e
                        break
                yield {"id": str(sent), "data": json.dumps(terminal)}
                return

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
                # Ensure client always gets phase_complete before we close.
                # Only send a synthetic terminal if the last event wasn't already terminal.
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
