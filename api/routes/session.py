import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from models.database import AnalysisState, Proposal, get_db
from models.schemas import InterventionRequest
from models.schemas import AskBackResponse
from services.agents.orchestrator import (
    add_intervention,
    get_events,
    get_pending_ask_backs,
    is_running,
    schedule_analysis,
    submit_ask_back_response,
)

router = APIRouter()


@router.post("/api/session/{session_id}/start-analysis")
async def start_analysis(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Start the analysis pipeline in the background."""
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

    # Verify we have RFP text (parsing is now synchronous, but handle edge cases)
    rfp_text = proposal.rfp_text or ""
    if len(rfp_text.strip()) < 20:
        raise HTTPException(
            status_code=400,
            detail="RFP text is empty. The document may not have parsed correctly. Please re-upload.",
        )

    # Fire off the analysis pipeline
    if not schedule_analysis(session_id):
        return {"status": "already_running"}

    return {"status": "started", "session_id": session_id}


@router.get("/api/session/{session_id}/stream")
async def stream_analysis(session_id: str, request: Request):
    """SSE endpoint — streams agent debate events with event IDs for reconnect."""

    # Resume from Last-Event-ID if the browser auto-reconnected
    last_id = request.headers.get("last-event-id")
    resume_from = int(last_id) + 1 if last_id and last_id.isdigit() else 0

    async def event_generator():
        sent = resume_from
        max_empty_ticks = 3600  # Allow a five-minute review plus processing time
        empty_ticks = 0

        # Handle reconnect to an already-finished pipeline
        if resume_from > 0 and not is_running(session_id):
            events = get_events(session_id)
            if resume_from >= len(events):
                # Re-send the terminal event so the client closes cleanly
                terminal = {"event": "error", "message": "Analysis ended before saving."}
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
                # Never claim success without a commit event.
                # Only send a synthetic terminal if the last event wasn't already terminal.
                last_evt = events[-1] if events else {}
                if last_evt.get("event") not in ("phase_complete", "error"):
                    yield {
                        "id": str(sent),
                        "data": json.dumps({"event": "error", "message": "Analysis ended before saving."}),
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
async def respond_to_ask_back(session_id: str, body: AskBackResponse):
    """Submit a response to an ask-back question from the feasibility gateway."""
    if not is_running(session_id):
        raise HTTPException(status_code=400, detail="No analysis running for this session")

    if not submit_ask_back_response(session_id, {
        "question_id": body.question_id,
        "answer": body.answer,
    }):
        raise HTTPException(409, "Question closed or already answered")

    return {"status": "response_received", "question_id": body.question_id}


@router.get("/api/session/{session_id}/ask-backs")
async def get_ask_backs(session_id: str):
    """Get pending ask-back questions for a session (for SSE reconnect recovery)."""
    return {"pending": get_pending_ask_backs(session_id)}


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
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id).limit(1)
    row = await db.execute(stmt)
    state = row.scalars().first()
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
    stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id).limit(1)
    row = await db.execute(stmt)
    state = row.scalars().first()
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
    done_labels = {
        "analyst": "Analysis complete",
        "architect": "Architecture complete",
        "estimator": "Estimates complete",
    }

    for agent_data in (state.agent_messages or []):
        agent = agent_data.get("agent", "")
        result = agent_data.get("result", {})

        if agent not in agent_order:
            continue

        # Agent start
        events.append({
            "event": "agent_start",
            "agent": agent,
            "status": status_labels.get(agent, "Processing..."),
        })

        display = result.get("display", {})

        if display:
            # Emit individual display blocks (matches live stream format)
            for point in display.get("points", []):
                events.append({
                    "event": "agent_point",
                    "agent": agent,
                    "data": point,
                })

            for risk in display.get("risks", []):
                events.append({
                    "event": "agent_risk",
                    "agent": agent,
                    "data": risk,
                })

            # Good to know (new format)
            for note in display.get("good_to_know", []):
                events.append({
                    "event": "agent_note",
                    "agent": agent,
                    "data": note,
                })

            # Backward compat: old data with "missing" key → emit as agent_note
            if not display.get("good_to_know") and display.get("missing"):
                for item in display["missing"]:
                    events.append({
                        "event": "agent_note",
                        "agent": agent,
                        "data": {
                            "id": item.get("id", ""),
                            "note": item.get("question", ""),
                            "context": item.get("context", ""),
                        },
                    })

            confidence = display.get("confidence", 0.75)
        else:
            # Fallback for old data without display block
            fallback_text = _fallback_insight(agent, result)
            if fallback_text:
                events.append({
                    "event": "agent_point",
                    "agent": agent,
                    "data": {"text": fallback_text, "page_ref": None},
                })

            # Emit top-level risks as agent_risk
            for risk in result.get("risks", [])[:3]:
                events.append({
                    "event": "agent_risk",
                    "agent": agent,
                    "data": {
                        "id": risk.get("id", ""),
                        "severity": risk.get("severity", "medium"),
                        "text": risk.get("description", str(risk)),
                        "page_ref": risk.get("page"),
                    },
                })

            confidence = 0.5

        # Agent done
        events.append({
            "event": "agent_done",
            "agent": agent,
            "status": done_labels.get(agent, "Complete"),
            "data": {"confidence": confidence},
            "result": result,
        })

    # Add confidence scores
    if state.confidence_scores:
        events.append({
            "event": "confidence_update",
            "scores": state.confidence_scores,
        })

    # Phase complete
    events.append({"event": "error", "message": "Analysis ended before saving."})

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
