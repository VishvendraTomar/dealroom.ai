from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import time
from pathlib import Path

from sqlalchemy import select

from config import API_DIR
from models.database import AnalysisState, Proposal, async_session
from services.agents.analyst import run_analyst, respond_to_challenge as analyst_respond
from services.agents.architect import run_architect, challenge_analyst, respond_to_challenge as architect_respond
from services.agents.estimator import run_estimator, challenge_architect
from services.agents.devils_advocate import run_devils_advocate
from services.estimation_validator import enrich_module_features
from services.feasibility_checker import check_feasibility
from services.win_probability import calculate_win_probability

logger = logging.getLogger(__name__)

CACHE_DIR = API_DIR / "data" / "demo_cache"

# In-memory stores keyed by session_id
_analysis_events: dict[str, list[dict]] = {}
_interventions: dict[str, list[dict]] = {}
_running: dict[str, bool] = {}

# Ask-back mechanism: pipeline pause/resume
_ask_back_events: dict[str, asyncio.Event] = {}
_ask_back_responses: dict[str, dict] = {}
_ask_back_pending: dict[str, list[dict]] = {}

ASK_BACK_TIMEOUT = 300  # 5 minutes


def get_events(session_id: str) -> list[dict]:
    return _analysis_events.get(session_id, [])


def add_intervention(session_id: str, intervention: dict):
    _interventions.setdefault(session_id, []).append(intervention)


def is_running(session_id: str) -> bool:
    return _running.get(session_id, False)


def submit_ask_back_response(session_id: str, response: dict):
    """Called by the API endpoint when user responds to an ask-back question."""
    _ask_back_responses.setdefault(session_id, {})
    qid = response.get("question_id", "")
    _ask_back_responses[session_id][qid] = response.get("answer")

    # Check if all pending questions have been answered
    pending = _ask_back_pending.get(session_id, [])
    answered_ids = set(_ask_back_responses.get(session_id, {}).keys())
    pending_ids = {q["question_id"] for q in pending}

    if pending_ids and pending_ids.issubset(answered_ids):
        event = _ask_back_events.get(session_id)
        if event:
            event.set()


def get_pending_ask_backs(session_id: str) -> list[dict]:
    """Return unanswered ask-back questions for a session (for SSE reconnect recovery)."""
    return _ask_back_pending.get(session_id, [])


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


async def _wait_for_ask_back(
    session_id: str,
    questions: list[dict],
    events: list[dict],
) -> dict:
    """Emit ask-back SSE events and wait for user responses.

    Returns dict mapping question_id -> answer.
    Raises asyncio.TimeoutError if user doesn't respond in time.
    """
    _ask_back_events[session_id] = asyncio.Event()
    _ask_back_responses.setdefault(session_id, {})
    _ask_back_pending[session_id] = questions

    # Emit SSE events for each question
    for q in questions:
        events.append({
            "event": "ask_back",
            "agent": "system",
            "question_id": q["question_id"],
            "question_type": q["type"],
            "question": q["question"],
            "context": q.get("context", ""),
            "options": q.get("options", []),
        })

    try:
        await asyncio.wait_for(
            _ask_back_events[session_id].wait(),
            timeout=ASK_BACK_TIMEOUT,
        )
        return _ask_back_responses.get(session_id, {})
    finally:
        _ask_back_events.pop(session_id, None)
        _ask_back_pending.pop(session_id, None)


async def _replay_cached(session_id: str, cached: dict):
    """Replay cached events with small delays for a realistic War Room feel."""
    events = _analysis_events[session_id]

    for evt in cached.get("events", []):
        # Skip ask-back events during replay (already answered)
        if evt.get("event") == "ask_back":
            continue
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

    t_pipeline = time.monotonic()
    logger.info("[PIPELINE] START session=%s", session_id)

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
        t_step = time.monotonic()
        analyst_result = {}
        async for evt in run_analyst(rfp_text, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                analyst_result = evt.get("result", {})

        logger.info("[ANALYST] DONE: %.1fs | reqs=%d risks=%d",
                    time.monotonic() - t_step,
                    len(analyst_result.get("requirements", [])),
                    len(analyst_result.get("risks", [])))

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
        t_step = time.monotonic()
        architect_result = {}
        async for evt in run_architect(rfp_text, analyst_result, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                architect_result = evt.get("result", {})

        logger.info("[ARCHITECT] DONE: %.1fs | modules=%d",
                    time.monotonic() - t_step,
                    len(architect_result.get("modules", [])))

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

        # ── DEBATE: Architect challenges Analyst (BACKGROUND) ─
        # Runs in parallel with enrichment+feasibility+estimator.
        # Debate result is NOT consumed by the estimator — it only
        # produces events + evolution_trail entries.
        t_debate = time.monotonic()
        debate_buffer: list[dict] = []

        async def _run_analyst_debate():
            try:
                _challenge = await challenge_analyst(analyst_result, architect_result)
                if _challenge:
                    round_history = await _run_debate_round(
                        debate_buffer, "architect", _challenge, "analyst",
                        analyst_respond, analyst_result, evolution_trail,
                    )
                    debate_history.extend(round_history)
            except Exception as exc:
                debate_buffer.append({"event": "agent_insight", "agent": "architect", "text": f"Debate skipped: {exc}"})

        analyst_debate_task = asyncio.create_task(_run_analyst_debate())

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

        # ── Feature Enrichment (between Architect and Estimator) ──
        t_enrich = time.monotonic()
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
        logger.info("[ENRICHMENT] DONE: %.1fs", time.monotonic() - t_enrich)

        # ── Feasibility Gateway ─────────────────────────────
        feasibility_data = None
        try:
            enriched_for_check = architect_result.get("_enriched_modules", [])
            if enriched_for_check:
                feasibility_result = check_feasibility(enriched_for_check, analyst_result)
                mvp = feasibility_result.mvp_floor

                # Emit MVP floor insight
                if mvp.feature_count > 0:
                    events.append({
                        "event": "agent_insight",
                        "agent": "system",
                        "text": (
                            f"MVP floor: {mvp.feature_count} must-have features across "
                            f"{mvp.module_count} modules = {mvp.must_have_hours:.0f}h "
                            f"→ ${mvp.must_have_cost:,.0f} / "
                            f"{mvp.must_have_weeks:.1f} weeks ({mvp.team_size} team)"
                        ),
                    })

                # Step A: Handle missing constraints
                if feasibility_result.missing_constraints:
                    ask_back_questions = []

                    if "budget" in feasibility_result.missing_constraints:
                        ask_back_questions.append({
                            "question_id": "budget_constraint",
                            "type": "budget",
                            "question": "No budget was specified in the RFP. What is the client's approximate budget range?",
                            "context": (
                                f"Based on scope ({mvp.feature_count} must-have features), "
                                f"the minimum viable cost is ${mvp.must_have_cost:,.0f}."
                            ),
                            "options": [
                                {"id": "under_mvp", "label": f"Under ${mvp.must_have_cost * 0.5:,.0f}", "value": {"low": 0, "high": mvp.must_have_cost * 0.5}},
                                {"id": "around_mvp", "label": f"${mvp.must_have_cost * 0.5:,.0f} – ${mvp.must_have_cost:,.0f}", "value": {"low": mvp.must_have_cost * 0.5, "high": mvp.must_have_cost}},
                                {"id": "comfortable", "label": f"${mvp.must_have_cost:,.0f} – ${mvp.must_have_cost * 1.5:,.0f}", "value": {"low": mvp.must_have_cost, "high": mvp.must_have_cost * 1.5}},
                                {"id": "flexible", "label": f"Over ${mvp.must_have_cost * 1.5:,.0f}", "value": {"low": mvp.must_have_cost * 1.5, "high": mvp.must_have_cost * 2.5}},
                                {"id": "no_constraint", "label": "Unknown / Skip", "value": None},
                            ],
                        })

                    if "timeline" in feasibility_result.missing_constraints:
                        ask_back_questions.append({
                            "question_id": "timeline_constraint",
                            "type": "timeline",
                            "question": "No timeline was specified in the RFP. What is the expected delivery timeframe?",
                            "context": (
                                f"The minimum viable timeline for must-have features is "
                                f"{mvp.must_have_weeks:.1f} weeks with a {mvp.team_size} team."
                            ),
                            "options": [
                                {"id": "very_tight", "label": f"Under {max(2, int(mvp.must_have_weeks * 0.5))} weeks", "value": {"weeks_low": 0, "weeks_high": max(2, mvp.must_have_weeks * 0.5)}},
                                {"id": "tight", "label": f"{int(mvp.must_have_weeks * 0.5)}–{int(mvp.must_have_weeks)} weeks", "value": {"weeks_low": mvp.must_have_weeks * 0.5, "weeks_high": mvp.must_have_weeks}},
                                {"id": "standard", "label": f"{int(mvp.must_have_weeks)}–{int(mvp.must_have_weeks * 1.5)} weeks", "value": {"weeks_low": mvp.must_have_weeks, "weeks_high": mvp.must_have_weeks * 1.5}},
                                {"id": "comfortable", "label": f"Over {int(mvp.must_have_weeks * 1.5)} weeks", "value": {"weeks_low": mvp.must_have_weeks * 1.5, "weeks_high": mvp.must_have_weeks * 2.5}},
                                {"id": "no_constraint", "label": "No deadline / Skip", "value": None},
                            ],
                        })

                    if ask_back_questions:
                        try:
                            responses = await _wait_for_ask_back(session_id, ask_back_questions, events)

                            # Incorporate budget response
                            budget_answer = responses.get("budget_constraint")
                            if budget_answer and isinstance(budget_answer, dict):
                                feasibility_result.budget_constraint.detection_type = "explicit"
                                feasibility_result.budget_constraint.amount_low = budget_answer.get("low")
                                feasibility_result.budget_constraint.amount_high = budget_answer.get("high")
                                feasibility_result.budget_constraint.confidence = 1.0
                                high = budget_answer.get("high")
                                if high is not None and mvp.must_have_cost > 0:
                                    feasibility_result.budget_feasible = high >= mvp.must_have_cost * 0.6
                                    feasibility_result.budget_gap = high - mvp.must_have_cost

                            # Incorporate timeline response
                            timeline_answer = responses.get("timeline_constraint")
                            if timeline_answer and isinstance(timeline_answer, dict):
                                feasibility_result.timeline_constraint.detection_type = "explicit"
                                feasibility_result.timeline_constraint.weeks_low = timeline_answer.get("weeks_low")
                                feasibility_result.timeline_constraint.weeks_high = timeline_answer.get("weeks_high")
                                feasibility_result.timeline_constraint.confidence = 1.0
                                high_w = timeline_answer.get("weeks_high")
                                if high_w is not None and mvp.must_have_weeks > 0:
                                    feasibility_result.timeline_feasible = high_w >= mvp.must_have_weeks * 0.5
                                    feasibility_result.timeline_gap = high_w - mvp.must_have_weeks

                            events.append({
                                "event": "agent_insight",
                                "agent": "system",
                                "text": "Constraints received. Rechecking feasibility…",
                            })
                        except asyncio.TimeoutError:
                            events.append({
                                "event": "agent_insight",
                                "agent": "system",
                                "text": "No response within timeout. Proceeding without budget/timeline constraints.",
                            })

                # Step B: Handle infeasibility
                is_infeasible = (
                    feasibility_result.budget_feasible is False
                    or feasibility_result.timeline_feasible is False
                )

                if is_infeasible:
                    alert_parts = []
                    if feasibility_result.budget_feasible is False:
                        bh = feasibility_result.budget_constraint.amount_high
                        alert_parts.append(
                            f"Budget ${bh:,.0f} vs MVP minimum ${mvp.must_have_cost:,.0f} "
                            f"(shortfall: ${abs(feasibility_result.budget_gap or 0):,.0f})"
                        )
                    if feasibility_result.timeline_feasible is False:
                        th = feasibility_result.timeline_constraint.weeks_high
                        alert_parts.append(
                            f"Timeline {th:.0f}w vs MVP minimum {mvp.must_have_weeks:.1f}w "
                            f"(shortfall: {abs(feasibility_result.timeline_gap or 0):.1f}w)"
                        )

                    events.append({
                        "event": "infeasible_alert",
                        "agent": "system",
                        "alerts": alert_parts,
                        "mvp_cost": mvp.must_have_cost,
                        "mvp_weeks": mvp.must_have_weeks,
                        "mvp_features": mvp.feature_count,
                        "recommendations": feasibility_result.recommendations,
                    })

                    # Ask user how to proceed
                    try:
                        decision_responses = await _wait_for_ask_back(
                            session_id,
                            [{
                                "question_id": "feasibility_decision",
                                "type": "feasibility_decision",
                                "question": "The stated constraints are below the minimum viable project. How would you like to proceed?",
                                "context": " | ".join(alert_parts),
                                "options": [
                                    {"id": "proceed_anyway", "label": "Proceed Anyway", "description": "Generate strategies acknowledging constraints may not be met"},
                                    {"id": "reduce_scope", "label": "Reduce Scope to MVP", "description": "Focus estimator on must-have features only"},
                                    {"id": "ignore_constraints", "label": "Ignore Constraints", "description": "Remove budget/timeline limits and estimate full scope"},
                                ],
                            }],
                            events,
                        )

                        decision = decision_responses.get("feasibility_decision", "proceed_anyway")
                        if decision == "reduce_scope":
                            _interventions.setdefault(session_id, []).append({
                                "type": "preset",
                                "value": "Focus on MVP features only, defer nice-to-haves to Phase 2",
                            })
                            events.append({
                                "event": "agent_insight",
                                "agent": "system",
                                "text": "Scope reduced to MVP. Estimator will focus on must-have features only.",
                            })
                        elif decision == "ignore_constraints":
                            events.append({
                                "event": "agent_insight",
                                "agent": "system",
                                "text": "Budget/timeline constraints removed. Estimating full scope.",
                            })
                        else:
                            events.append({
                                "event": "agent_insight",
                                "agent": "system",
                                "text": "Proceeding with full estimation. Strategies will note constraint gaps.",
                            })
                    except asyncio.TimeoutError:
                        events.append({
                            "event": "agent_insight",
                            "agent": "system",
                            "text": "No decision received. Proceeding with standard estimation.",
                        })
                else:
                    # Feasible or no constraints — brief confirmation
                    if feasibility_result.budget_feasible is True or feasibility_result.timeline_feasible is True:
                        parts = []
                        if feasibility_result.budget_feasible is True:
                            parts.append("budget")
                        if feasibility_result.timeline_feasible is True:
                            parts.append("timeline")
                        events.append({
                            "event": "agent_insight",
                            "agent": "system",
                            "text": f"Feasibility check passed: {' and '.join(parts)} constraints are achievable.",
                        })

                    # Emit warnings for tight constraints
                    for rec in feasibility_result.recommendations:
                        events.append({
                            "event": "agent_flag",
                            "agent": "system",
                            "type": "constraint_warning",
                            "severity": "medium",
                            "message": rec,
                        })

                # Store feasibility data for downstream use
                feasibility_data = {
                    "mvp_cost": mvp.must_have_cost,
                    "mvp_weeks": mvp.must_have_weeks,
                    "mvp_features": mvp.feature_count,
                    "budget_feasible": feasibility_result.budget_feasible,
                    "timeline_feasible": feasibility_result.timeline_feasible,
                    "budget_status": feasibility_result.budget_status,
                    "timeline_status": feasibility_result.timeline_status,
                    "budget_gap": feasibility_result.budget_gap,
                    "timeline_gap": feasibility_result.timeline_gap,
                }
                architect_result["_feasibility"] = feasibility_data

                # Evolution trail
                evolution_trail.append({
                    "phase": "feasibility",
                    "agent": "system",
                    "key_changes": [
                        {
                            "field": "mvp_floor",
                            "value": f"${mvp.must_have_cost:,.0f} / {mvp.must_have_weeks:.1f}w",
                            "reason": "Minimum viable project from enriched features",
                        },
                    ],
                })

        except Exception as e:
            events.append({
                "event": "agent_insight",
                "agent": "system",
                "text": f"Feasibility check skipped: {e}",
            })

        interventions = _interventions.get(session_id, [])

        # ── Agent 3: Estimator ───────────────────────────────
        t_step = time.monotonic()
        enriched = architect_result.get("_enriched_modules")
        logger.info("[ESTIMATOR] START | enriched_modules=%s count=%d",
                    enriched is not None,
                    len(enriched) if enriched else 0)
        estimator_result = {}
        async for evt in run_estimator(rfp_text, analyst_result, architect_result, interventions):
            events.append(evt)
            if evt.get("event") == "agent_done":
                estimator_result = evt.get("result", {})
        logger.info("[ESTIMATOR] DONE: %.1fs | path=%s",
                    time.monotonic() - t_step,
                    "deterministic" if enriched else "llm")

        # ── Collect Architect→Analyst debate ──────────────────
        await analyst_debate_task
        for evt in debate_buffer:
            events.append(evt)
        logger.info("[DEBATE] Architect→Analyst: %.1fs, %d events",
                    time.monotonic() - t_debate, len(debate_buffer))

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

        # ── PARALLEL: Challenge + Devil's Advocate ─────────────
        t_step = time.monotonic()
        # Run challenge_architect and devil's advocate concurrently
        # to save 30-60s (whichever finishes first runs "for free").

        async def _run_challenge_task():
            try:
                return await challenge_architect(architect_result, estimator_result)
            except Exception as e:
                logger.warning("Challenge architect failed: %s", e)
                return None

        async def _collect_devils_advocate():
            da_events = []
            da_result = {}
            try:
                async for evt in run_devils_advocate(analyst_result, architect_result, estimator_result):
                    da_events.append(evt)
                    if evt.get("event") == "agent_done":
                        da_result = evt.get("result", {})
            except Exception as e:
                da_events.append({"event": "agent_insight", "agent": "devils_advocate", "text": f"Stress test skipped: {e}"})
                da_events.append({"event": "agent_done", "agent": "devils_advocate", "status": "Stress test skipped", "result": {}})
            return da_events, da_result

        challenge_task = asyncio.create_task(_run_challenge_task())
        da_task = asyncio.create_task(_collect_devils_advocate())

        # Await challenge first (usually faster), then run debate round if needed
        est_challenge = await challenge_task
        if est_challenge:
            try:
                round_history = await _run_debate_round(
                    events, "estimator", est_challenge, "architect",
                    architect_respond, architect_result, evolution_trail,
                )
                debate_history.extend(round_history)
            except Exception as e:
                events.append({"event": "agent_insight", "agent": "estimator", "text": f"Debate skipped: {e}"})

        # Then await devil's advocate and emit its buffered events
        da_events, devils_advocate_result = await da_task
        for evt in da_events:
            events.append(evt)

        logger.info("[POST-ESTIMATOR] DONE: %.1fs (Challenge+DA parallel)",
                    time.monotonic() - t_step)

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
        logger.info("[PIPELINE] TOTAL: %.1fs session=%s", time.monotonic() - t_pipeline, session_id)
        events.append({"event": "phase_complete", "phase": "war_room"})

    except Exception as e:
        events.append({"event": "error", "message": str(e)})
    finally:
        _running[session_id] = False
        _interventions.pop(session_id, None)
        _ask_back_events.pop(session_id, None)
        _ask_back_responses.pop(session_id, None)
        _ask_back_pending.pop(session_id, None)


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
