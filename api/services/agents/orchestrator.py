from __future__ import annotations

import asyncio
import hashlib
import json
from pathlib import Path

from sqlalchemy import select

from config import API_DIR
from models.database import AnalysisState, Proposal, async_session
from services.agents.analyst import run_analyst, respond_to_challenge as analyst_respond
from services.agents.architect import run_architect, challenge_analyst, respond_to_challenge as architect_respond
from services.agents.estimator import run_estimator, challenge_architect
from services.agents.devils_advocate import run_devils_advocate
from services.estimation_validator import enrich_module_features
from services.win_probability import calculate_win_probability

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
    if not rfp_text or len(rfp_text.strip()) < 200:
        return None  # Never load cache for trivially short/empty RFP text
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = CACHE_DIR / f"{_rfp_hash(rfp_text)}.json"
    if cache_file.exists():
        try:
            cached = json.loads(cache_file.read_text())
            # Validate cached data has real modules (not just the prompt example)
            modules = cached.get("architect_result", {}).get("modules", [])
            if len(modules) < 2:
                cache_file.unlink(missing_ok=True)
                return None
            return cached
        except Exception:
            return None
    return None


def _save_cache(rfp_text: str, data: dict):
    """Save analysis results to cache."""
    if not rfp_text or len(rfp_text.strip()) < 200:
        return  # Don't cache results from trivially short/empty RFP text
    # Don't cache if architect produced fewer than 2 modules (likely bad output)
    modules = data.get("architect_result", {}).get("modules", [])
    if len(modules) < 2:
        return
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
        elif event_type in ("agent_insight", "debate_resolved"):
            await asyncio.sleep(0.15)
        elif event_type in ("agent_challenge", "agent_rebuttal", "objection", "counter_argument"):
            await asyncio.sleep(0.2)
        elif event_type == "agent_flag":
            await asyncio.sleep(0.1)
        # Skip delay for agent_stream (fast replay)

    # Ensure phase_complete is always the final event
    if not any(e.get("event") == "phase_complete" for e in events):
        events.append({"event": "phase_complete", "phase": "war_room"})


async def _run_debate_round(
    events: list[dict],
    challenger_agent: str,
    challenge: dict,
    defender_agent: str,
    defender_respond_fn,
    defender_result: dict,
    evolution_trail: list[dict],
) -> list[dict]:
    """Run a single debate round: challenge → response → resolution."""
    debate_history = []

    # Emit challenge
    challenge_event = {
        "event": "agent_challenge",
        "from": challenger_agent,
        "to": defender_agent,
        "message": challenge.get("message", ""),
        "target_point": challenge.get("target_point", ""),
    }
    events.append(challenge_event)
    debate_history.append(challenge_event)

    # Get response from defender
    response = await defender_respond_fn(challenge, defender_result)

    rebuttal_event = {
        "event": "agent_rebuttal",
        "from": defender_agent,
        "to": challenger_agent,
        "action": response.get("action", "concede"),
        "message": response.get("message", ""),
        "resolution": response.get("resolution", ""),
    }
    events.append(rebuttal_event)
    debate_history.append(rebuttal_event)

    # Emit resolution
    resolution_event = {
        "event": "debate_resolved",
        "topic": challenge.get("target_point", "Unspecified"),
        "resolution": response.get("resolution", "No change"),
        "action": response.get("action", "concede"),
        "rounds": 1,
    }
    events.append(resolution_event)
    debate_history.append(resolution_event)

    # Track in evolution trail
    evolution_trail.append({
        "phase": "debate",
        "agents": [challenger_agent, defender_agent],
        "key_changes": [{
            "field": "risk_assessment" if defender_agent == "analyst" else "architecture",
            "change": response.get("resolution", ""),
            "reason": challenge.get("message", ""),
        }],
    })

    return debate_history


async def run_analysis(session_id: str):
    """Run the full agent pipeline with adversarial debate and devil's advocate."""
    events: list[dict] = []
    _analysis_events[session_id] = events
    _running[session_id] = True
    evolution_trail: list[dict] = []
    debate_history: list[dict] = []

    try:
        # Load RFP text from DB (parsing is now synchronous — text should always be present)
        rfp_text = ""
        async with async_session() as db:
            stmt = select(Proposal).where(Proposal.id == session_id)
            row = await db.execute(stmt)
            proposal = row.scalar_one_or_none()
            if not proposal:
                events.append({"event": "error", "message": "Session not found"})
                return

            rfp_text = proposal.rfp_text or ""

            if not rfp_text or len(rfp_text.strip()) < 20:
                events.append({
                    "event": "error",
                    "message": "RFP text is empty. Please re-upload the document.",
                })
                return

            proposal.status = "analyzing"
            await db.commit()

        # ── Check cache ─────────────────────────────────────
        cached = _load_cache(rfp_text)
        if cached:
            await _replay_cached(session_id, cached)
            try:
                await _save_to_db(
                    session_id,
                    cached.get("analyst_result", {}),
                    cached.get("architect_result", {}),
                    cached.get("estimator_result", {}),
                    cached.get("devils_advocate_result", {}),
                    cached.get("debate_history", []),
                    cached.get("evolution_trail", []),
                    cached.get("win_probability", {}),
                )
            except Exception:
                pass  # DB save is best-effort on cache replay
            events.append({"event": "phase_complete", "phase": "war_room"})
            return

        # ── Fresh run (no cache) ────────────────────────────
        interventions = _interventions.get(session_id, [])

        # ── Agent 1: Analyst ─────────────────────────────────
        analyst_result = {}
        async for evt in run_analyst(rfp_text, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                analyst_result = evt.get("result", {})

        # Evolution: Analyst phase
        evolution_trail.append({
            "phase": "analyst",
            "agent": "analyst",
            "key_changes": [
                {"field": "requirements", "value": f"{len(analyst_result.get('requirements', []))} requirements extracted", "reason": "RFP parsing and analysis"},
                {"field": "risks", "value": f"{len(analyst_result.get('risks', []))} risks identified", "reason": "Compliance and feasibility review"},
            ],
        })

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

        interventions = _interventions.get(session_id, [])

        # ── Agent 2: Architect ───────────────────────────────
        architect_result = {}
        async for evt in run_architect(rfp_text, analyst_result, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                architect_result = evt.get("result", {})

        # Evolution: Architect phase
        tech = architect_result.get("tech_stack", {})
        evolution_trail.append({
            "phase": "architect",
            "agent": "architect",
            "key_changes": [
                {"field": "tech_stack", "value": f"{tech.get('frontend', '?')} + {tech.get('backend', '?')}", "reason": tech.get("reasoning", "Based on requirements")[:150]},
                {"field": "modules", "value": f"{len(architect_result.get('modules', []))} modules designed", "reason": "Architecture breakdown"},
            ],
        })

        # ── DEBATE: Architect challenges Analyst ─────────────
        try:
            challenge = await challenge_analyst(analyst_result, architect_result)
            if challenge:
                round_history = await _run_debate_round(
                    events, "architect", challenge, "analyst",
                    analyst_respond, analyst_result, evolution_trail,
                )
                debate_history.extend(round_history)
        except Exception as e:
            events.append({"event": "agent_insight", "agent": "architect", "text": f"Debate skipped: {e}"})

        # Intermediate confidence after architect + debate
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

        # ── Feature Enrichment (between Architect and Estimator) ──
        try:
            enriched_modules = []
            for module in architect_result.get("modules", []):
                enriched = enrich_module_features(
                    module.get("name", ""),
                    module.get("features", []),
                )
                enriched_modules.append(enriched)
            architect_result["_enriched_modules"] = enriched_modules
            total_enriched = sum(len(m.get("features", [])) for m in enriched_modules)
            total_original = sum(len(m.get("features", [])) for m in architect_result.get("modules", []))
            if total_enriched > total_original:
                events.append({
                    "event": "agent_insight",
                    "agent": "system",
                    "text": f"Feature enrichment: {total_original} → {total_enriched} features "
                            f"({total_enriched - total_original} standard features auto-added from knowledge base)",
                })
        except Exception as e:
            events.append({
                "event": "agent_insight",
                "agent": "system",
                "text": f"Feature enrichment skipped: {e}",
            })

        interventions = _interventions.get(session_id, [])

        # ── Agent 3: Estimator ───────────────────────────────
        estimator_result = {}
        async for evt in run_estimator(rfp_text, analyst_result, architect_result, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                estimator_result = evt.get("result", {})

        # Evolution: Estimator phase
        strategies = estimator_result.get("strategies", {})
        balanced = strategies.get("balanced", {})
        evolution_trail.append({
            "phase": "estimator",
            "agent": "estimator",
            "key_changes": [
                {"field": "cost", "value": f"${balanced.get('total_cost', 'N/A')} (balanced)", "reason": "Cost estimation with pricing rules"},
                {"field": "timeline", "value": f"{balanced.get('timeline_weeks', '?')} weeks", "reason": "Based on team size and scope"},
            ],
        })

        # ── DEBATE: Estimator challenges Architect ───────────
        try:
            est_challenge = await challenge_architect(architect_result, estimator_result)
            if est_challenge:
                round_history = await _run_debate_round(
                    events, "estimator", est_challenge, "architect",
                    architect_respond, architect_result, evolution_trail,
                )
                debate_history.extend(round_history)
        except Exception as e:
            events.append({"event": "agent_insight", "agent": "estimator", "text": f"Debate skipped: {e}"})

        # ── Agent 4: Devil's Advocate ────────────────────────
        devils_advocate_result = {}
        try:
            async for evt in run_devils_advocate(analyst_result, architect_result, estimator_result):
                events.append(evt)
                if evt.get("event") == "agent_done":
                    devils_advocate_result = evt.get("result", {})
        except Exception as e:
            events.append({"event": "agent_insight", "agent": "devils_advocate", "text": f"Stress test skipped: {e}"})
            events.append({"event": "agent_done", "agent": "devils_advocate", "status": "Stress test skipped", "result": {}})

        # Evolution: Devil's Advocate phase
        objections = devils_advocate_result.get("objections", [])
        evolution_trail.append({
            "phase": "devils_advocate",
            "agent": "devils_advocate",
            "key_changes": [
                {"field": "stress_test", "value": f"{len(objections)} objections raised", "reason": "Client perspective stress test"},
                {"field": "strength", "value": f"{devils_advocate_result.get('overall_strength', '?')}/10", "reason": "Overall proposal defensibility"},
            ],
        })

        # ── Win Probability ──────────────────────────────────
        win_prob = {"score": 0.5, "factors": {}}
        try:
            win_prob = calculate_win_probability(
                analyst_result=analyst_result,
                architect_result=architect_result,
                estimator_result=estimator_result,
                devils_advocate_result=devils_advocate_result,
            )
            events.append({
                "event": "win_probability",
                "score": win_prob["score"],
                "factors": win_prob["factors"],
            })
        except Exception as e:
            events.append({"event": "agent_insight", "agent": "system", "text": f"Win probability note: {e}"})

        # Evolution: Final
        try:
            evolution_trail.append({
                "phase": "complete",
                "agent": "system",
                "key_changes": [
                    {"field": "win_probability", "value": f"{win_prob['score']*100:.0f}%", "reason": "Composite score from all factors"},
                ],
            })
            events.append({
                "event": "evolution_trail",
                "trail": evolution_trail,
            })
        except Exception:
            pass

        # Final confidence update
        events.append({
            "event": "confidence_update",
            "scores": {
                "requirements": 0.90,
                "tech_stack": 0.80,
                "estimates": 0.75,
                "timeline": 0.70,
                "overall": 0.80,
            },
        })

        # ── Save to database ─────────────────────────────────
        try:
            await _save_to_db(
                session_id, analyst_result, architect_result,
                estimator_result, devils_advocate_result,
                debate_history, evolution_trail, win_prob,
            )
        except Exception as e:
            events.append({"event": "agent_insight", "agent": "system", "text": f"Save note: {e}"})

        # ── Cache the results for future re-runs ─────────────
        # Filter events to only cacheable ones (skip raw stream chunks)
        try:
            cacheable_events = [
                e for e in events
                if e.get("event") != "agent_stream"
            ]
            _save_cache(rfp_text, {
                "events": cacheable_events,
                "analyst_result": _make_serializable(analyst_result),
                "architect_result": _make_serializable(architect_result),
                "estimator_result": _make_serializable(estimator_result),
                "devils_advocate_result": _make_serializable(devils_advocate_result),
                "debate_history": _make_serializable_list(debate_history),
                "evolution_trail": _make_serializable_list(evolution_trail),
                "win_probability": win_prob,
            })
        except Exception:
            pass  # Caching is best-effort

        # ── Phase complete (ALWAYS emitted) ───────────────────
        events.append({"event": "phase_complete", "phase": "war_room"})

    except Exception as e:
        events.append({"event": "error", "message": str(e)})
    finally:
        _running[session_id] = False
        _interventions.pop(session_id, None)


async def _save_to_db(
    session_id: str,
    analyst_result: dict,
    architect_result: dict,
    estimator_result: dict,
    devils_advocate_result: dict | None = None,
    debate_history: list[dict] | None = None,
    evolution_trail: list[dict] | None = None,
    win_probability: dict | None = None,
):
    """Persist analysis results to the database."""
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
            {"agent": "analyst", "result": _make_serializable(analyst_result)},
            {"agent": "architect", "result": _make_serializable(architect_result)},
            {"agent": "estimator", "result": _make_serializable(estimator_result)},
            {"agent": "devils_advocate", "result": _make_serializable(devils_advocate_result or {})},
            {"agent": "_meta", "debate_history": _make_serializable_list(debate_history or [])},
            {"agent": "_meta", "evolution_trail": _make_serializable_list(evolution_trail or [])},
            {"agent": "_meta", "win_probability": win_probability or {}},
        ]
        await db.commit()


def _make_serializable(data: dict) -> dict:
    """Ensure data is JSON-serializable."""
    try:
        json.dumps(data)
        return data
    except (TypeError, ValueError):
        return {"raw": str(data)}


def _make_serializable_list(data: list) -> list:
    """Ensure list data is JSON-serializable."""
    try:
        json.dumps(data)
        return data
    except (TypeError, ValueError):
        return [{"raw": str(item)} for item in data]
