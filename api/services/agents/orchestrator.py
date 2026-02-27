import asyncio
import json
from typing import AsyncGenerator

from sqlalchemy import select

from models.database import AnalysisState, Proposal, async_session
from services.agents.analyst import run_analyst
from services.agents.architect import run_architect
from services.agents.estimator import run_estimator


# In-memory stores keyed by session_id
_analysis_events: dict[str, list[dict]] = {}
_interventions: dict[str, list[dict]] = {}
_running: dict[str, bool] = {}


def get_events(session_id: str) -> list[dict]:
    return _analysis_events.get(session_id, [])


def add_intervention(session_id: str, intervention: dict):
    _interventions.setdefault(session_id, []).append(intervention)


def is_running(session_id: str) -> bool:
    return _running.get(session_id, False)


async def run_analysis(session_id: str):
    """Run the full 3-agent pipeline. Pushes events to the in-memory list."""
    events = []
    _analysis_events[session_id] = events
    _running[session_id] = True

    try:
        # Load RFP text from DB
        async with async_session() as db:
            stmt = select(Proposal).where(Proposal.id == session_id)
            row = await db.execute(stmt)
            proposal = row.scalar_one_or_none()
            if not proposal:
                events.append({"event": "error", "message": "Session not found"})
                return
            rfp_text = proposal.rfp_text
            proposal.status = "analyzing"
            await db.commit()

        interventions = _interventions.get(session_id, [])

        # ── Agent 1: Analyst ─────────────────────────────────
        analyst_result = {}
        async for evt in run_analyst(rfp_text, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                analyst_result = evt.get("result", {})

        # Intermediate confidence after analyst
        events.append({
            "event": "confidence_update",
            "scores": {
                "requirements": 0.75 if analyst_result.get("requirements") else 0.3,
                "tech_stack": 0.0,
                "estimates": 0.0,
                "timeline": 0.0,
                "overall": 0.25,
            },
        })

        # Check for new interventions between agents
        interventions = _interventions.get(session_id, [])

        # ── Agent 2: Architect ───────────────────────────────
        architect_result = {}
        async for evt in run_architect(rfp_text, analyst_result, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                architect_result = evt.get("result", {})

        # Intermediate confidence after architect
        events.append({
            "event": "confidence_update",
            "scores": {
                "requirements": 0.85,
                "tech_stack": 0.75 if architect_result.get("tech_stack") else 0.4,
                "estimates": 0.0,
                "timeline": 0.0,
                "overall": 0.50,
            },
        })

        interventions = _interventions.get(session_id, [])

        # ── Agent 3: Estimator ───────────────────────────────
        estimator_result = {}
        async for evt in run_estimator(rfp_text, analyst_result, architect_result, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                estimator_result = evt.get("result", {})

        # ── Save to database ─────────────────────────────────
        async with async_session() as db:
            # Update proposal status
            stmt = select(Proposal).where(Proposal.id == session_id)
            row = await db.execute(stmt)
            proposal = row.scalar_one()
            proposal.status = "analyzed"
            await db.commit()

            # Upsert analysis state
            stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id)
            row = await db.execute(stmt)
            state = row.scalar_one_or_none()
            if not state:
                state = AnalysisState(proposal_id=session_id)
                db.add(state)

            state.requirements = analyst_result.get("requirements", [])
            state.risks = analyst_result.get("risks", [])
            state.tech_stack = architect_result.get("tech_stack", {})
            state.modules = architect_result.get("modules", [])
            state.strategies = estimator_result.get("strategies", {})
            state.confidence_scores = estimator_result.get("confidence_scores", {})
            state.prototype_config = {
                "mapping": architect_result.get("prototype_mapping", []),
            }
            state.agent_messages = [
                {"agent": "analyst", "result": _make_serializable(analyst_result)},
                {"agent": "architect", "result": _make_serializable(architect_result)},
                {"agent": "estimator", "result": _make_serializable(estimator_result)},
            ]
            await db.commit()

        # ── Phase complete ────────────────────────────────────
        events.append({"event": "phase_complete", "phase": "war_room"})

    except Exception as e:
        events.append({"event": "error", "message": str(e)})
    finally:
        _running[session_id] = False
        # Clean up interventions
        _interventions.pop(session_id, None)


def _make_serializable(data: dict) -> dict:
    """Ensure data is JSON-serializable."""
    try:
        json.dumps(data)
        return data
    except (TypeError, ValueError):
        return {"raw": str(data)}
