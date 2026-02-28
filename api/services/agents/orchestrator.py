import asyncio
import hashlib
import json
from pathlib import Path

from sqlalchemy import select

from config import API_DIR
from models.database import AnalysisState, Proposal, async_session
from services.agents.analyst import run_analyst
from services.agents.architect import run_architect
from services.agents.estimator import run_estimator
from services.impact_generator import generate_impact_notes
from services.case_study_matcher import get_case_studies_for_proposal

CACHE_DIR = API_DIR / "data" / "demo_cache"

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


def _rfp_hash(rfp_text: str) -> str:
    """Short hash of RFP text for cache key."""
    return hashlib.sha256(rfp_text.encode()).hexdigest()[:16]


def _load_cache(rfp_text: str) -> dict | None:
    """Load cached analysis results for this RFP, if available."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = CACHE_DIR / f"{_rfp_hash(rfp_text)}.json"
    if cache_file.exists():
        try:
            return json.loads(cache_file.read_text())
        except Exception:
            return None
    return None


def _save_cache(rfp_text: str, data: dict):
    """Save analysis results to cache."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = CACHE_DIR / f"{_rfp_hash(rfp_text)}.json"
    try:
        cache_file.write_text(json.dumps(data, indent=2))
    except Exception:
        pass  # Non-critical — caching is best-effort


async def _replay_cached(session_id: str, cached: dict):
    """Replay cached events with small delays for a realistic War Room feel."""
    events = _analysis_events[session_id]

    for evt in cached.get("events", []):
        events.append(evt)
        # Small delay to make the stream feel real in the UI
        event_type = evt.get("event", "")
        if event_type in ("agent_start", "agent_done", "confidence_update", "phase_complete"):
            await asyncio.sleep(0.3)
        elif event_type in ("agent_point", "agent_insight"):
            await asyncio.sleep(0.15)
        elif event_type in ("agent_risk", "agent_flag"):
            await asyncio.sleep(0.1)
        elif event_type in ("agent_note", "agent_missing"):
            await asyncio.sleep(0.12)
        # Skip delay for agent_stream (fast replay)

    # Ensure phase_complete is always the final event
    if not any(e.get("event") == "phase_complete" for e in events):
        events.append({"event": "phase_complete", "phase": "war_room"})


async def run_analysis(session_id: str):
    """Run the full 3-agent pipeline. Pushes events to the in-memory list."""
    events: list[dict] = []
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

        # ── Check cache ─────────────────────────────────────
        cached = _load_cache(rfp_text)
        if cached:
            # Replay cached events into SSE stream
            await _replay_cached(session_id, cached)

            # Save to DB using cached LLM outputs (no new LLM calls)
            await _save_to_db(
                session_id,
                cached.get("analyst_result", {}),
                cached.get("architect_result", {}),
                cached.get("estimator_result", {}),
                cached_impact_notes=cached.get("impact_notes"),
                cached_case_studies=cached.get("case_studies"),
            )
            return

        # ── Fresh run (no cache) ────────────────────────────
        interventions = _interventions.get(session_id, [])
        insight_texts: dict[str, str] = {}

        # ── Agent 1: Analyst ─────────────────────────────────
        analyst_result = {}
        async for evt in run_analyst(rfp_text, interventions):
            events.append(evt)
            if evt.get("event") == "agent_insight" and evt.get("agent") == "analyst":
                insight_texts["analyst"] = evt.get("text", "")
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
            if evt.get("event") == "agent_insight" and evt.get("agent") == "architect":
                insight_texts["architect"] = evt.get("text", "")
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
            if evt.get("event") == "agent_insight" and evt.get("agent") == "estimator":
                insight_texts["estimator"] = evt.get("text", "")
            if evt.get("event") == "agent_done":
                estimator_result = evt.get("result", {})

        # ── Generate LLM outputs once (impact notes + case studies) ─────
        # Wrapped in try/except so failures here don't prevent DB save
        impact_notes: list = []
        case_studies: list = []
        try:
            modules = architect_result.get("modules", [])
            impact_notes = await generate_impact_notes(modules)
            case_studies = await get_case_studies_for_proposal(
                analyst_result=analyst_result,
                architect_result=architect_result,
                limit=3,
            )
        except Exception as e:
            events.append({"event": "agent_stream", "agent": "system", "chunk": f"Warning: post-analysis enrichment failed ({e}), continuing..."})

        # ── Save to database with pre-generated LLM outputs ────
        await _save_to_db(
            session_id, analyst_result, architect_result, estimator_result,
            cached_impact_notes=impact_notes,
            cached_case_studies=case_studies,
            insight_texts=insight_texts,
        )

        # ── Phase complete ────────────────────────────────────
        events.append({"event": "phase_complete", "phase": "war_room"})

        # ── Cache the results for future re-runs ─────────────
        # Filter events to only cacheable ones (skip raw stream chunks)
        cacheable_events = [
            e for e in events
            if e.get("event") != "agent_stream"
        ]
        _save_cache(rfp_text, {
            "events": cacheable_events,
            "analyst_result": _make_serializable(analyst_result),
            "architect_result": _make_serializable(architect_result),
            "estimator_result": _make_serializable(estimator_result),
            "impact_notes": impact_notes,
            "case_studies": case_studies,
        })

    except Exception as e:
        events.append({"event": "error", "message": str(e)})
    finally:
        _running[session_id] = False
        # Clean up interventions
        _interventions.pop(session_id, None)


async def _save_to_db(
    session_id: str,
    analyst_result: dict,
    architect_result: dict,
    estimator_result: dict,
    cached_impact_notes: list | None = None,
    cached_case_studies: list | None = None,
    insight_texts: dict[str, str] | None = None,
):
    """Persist analysis results to the database, including cached LLM outputs.

    Impact notes and case studies are expected to be pre-generated and passed in.
    This avoids any LLM calls in this function.
    """
    impact_notes = cached_impact_notes or []
    case_studies = cached_case_studies or []
    texts = insight_texts or {}

    async with async_session() as db:
        # Update proposal status
        stmt = select(Proposal).where(Proposal.id == session_id)
        row = await db.execute(stmt)
        proposal = row.scalar_one()
        proposal.status = "analyzed"

        # Extract client/project name from analyst result, fall back to filename
        project_name = analyst_result.get("project_name", "")
        if project_name:
            proposal.client_name = project_name
        elif proposal.rfp_filename and not proposal.client_name:
            import os
            stem = os.path.splitext(proposal.rfp_filename)[0]
            proposal.client_name = stem.replace("_", " ").replace("-", " ")

        await db.commit()

        # Upsert analysis state
        stmt = select(AnalysisState).where(AnalysisState.proposal_id == session_id).limit(1)
        row = await db.execute(stmt)
        state = row.scalars().first()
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
            {"agent": "analyst", "result": _make_serializable(analyst_result), "insight_text": texts.get("analyst", "")},
            {"agent": "architect", "result": _make_serializable(architect_result), "insight_text": texts.get("architect", "")},
            {"agent": "estimator", "result": _make_serializable(estimator_result), "insight_text": texts.get("estimator", "")},
        ]
        # Cache LLM outputs (generated once during analysis, reused in generate-living)
        state.impact_notes = impact_notes
        state.case_studies = case_studies
        state.feature_estimates = estimator_result.get("feature_estimates", [])
        await db.commit()


def _make_serializable(data: dict) -> dict:
    """Ensure data is JSON-serializable."""
    try:
        json.dumps(data)
        return data
    except (TypeError, ValueError):
        return {"raw": str(data)}
