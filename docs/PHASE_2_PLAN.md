# Phase 2: Advanced Features (Deferred)

## Overview
Phase 2 introduces advanced capabilities: client persona system with AI detection, and API-based phase transitions enabling true human-in-the-loop workflows.

## Prerequisites
Phase 2 requires Phase 1 completion:
- ✅ Client schema must exist (for persona fields)
- ✅ Case study knowledge base must be populated
- ✅ Agent prompts must be optimized

## Current State
- **Orchestrator:** Single `run_analysis()` function in `/api/services/agents/orchestrator.py` runs all 3 agents sequentially
- **No phase control:** No pause points between agents, no human feedback injection

---

## TODO Checklist

### 1. Client Persona System
- [ ] Add persona fields to Client and Proposal tables
- [ ] Create `/api/services/persona_detector.py`
- [ ] Update agent prompts with persona-aware sections
- [ ] Add persona override endpoint
- [ ] Implement dynamic ask-back question complexity

### 2. API-Based Phase Transitions
- [ ] Refactor orchestrator into separate phase functions
- [ ] Add intermediate result storage to Proposal table
- [ ] Create phase control API endpoints
- [ ] Implement human feedback injection
- [ ] Update SSE events for phase transitions

---

## 1. Client Persona System

### 1.1 Three Personas

| Persona | Communication Style | Ask-back Questions | Focus |
|---------|---------------------|-------------------|-------|
| **Technical** | Precise terminology, protocols, architecture details | "Should auth support SAML 2.0 or OAuth2 with PKCE?" | Technical accuracy |
| **Non-technical** | Plain language, business outcomes, simple choices | "Do users log in with company accounts or create new ones?" | Business value |
| **Budget-focused** | Cost implications, priority vs nice-to-have | "Is real-time sync must-have or would hourly updates work?" | ROI and cost |

### 1.2 Database Changes

```python
# Update Client table
class Client(Base):
    __tablename__ = "clients"
    # ... existing fields ...
    detected_persona = Column(String, default="balanced")  # technical, non_technical, budget_focused
    persona_override = Column(String, nullable=True)  # presales can override
    persona_signals = Column(JSON, default=dict)  # signals that led to detection
```

```python
# Update Proposal table for phase tracking
class Proposal(Base):
    # ... existing fields ...
    current_phase = Column(String, default="draft")
    # Phases: draft, analyst_pending, analyst_review, architect_pending, architect_review, estimator_pending, complete
    analyst_result = Column(JSON, nullable=True)
    architect_result = Column(JSON, nullable=True)
    human_feedback = Column(JSON, default=list)  # [{phase, feedback, timestamp}]
```

### 1.3 Persona Detection Service

```python
# /api/services/persona_detector.py

PERSONA_SIGNALS = {
    "technical": [
        "API", "architecture", "microservices", "CI/CD", "containerization",
        "scalability", "latency", "throughput", "database schema", "REST",
        "GraphQL", "WebSocket", "load balancing", "kubernetes", "docker",
        "OAuth", "JWT", "encryption", "protocol"
    ],
    "non_technical": [
        "user experience", "brand", "look and feel", "simple", "easy to use",
        "intuitive", "customer journey", "stakeholder", "business value",
        "end user", "workflow", "process", "team adoption"
    ],
    "budget_focused": [
        "cost", "budget", "ROI", "cost-effective", "phased approach",
        "MVP", "minimum viable", "timeline", "deadline", "within budget",
        "price", "competitive pricing", "value for money", "investment",
        "fiscal", "quarterly"
    ]
}


async def detect_persona(
    rfp_text: str,
    analyst_result: dict
) -> dict:
    """Detect client persona from RFP text and analyst findings.

    Returns:
        {
            "persona": "technical|non_technical|budget_focused",
            "confidence": 0.85,
            "signals": [
                {"type": "technical", "evidence": "API mentioned 12 times"},
                {"type": "budget_focused", "evidence": "ROI emphasized in intro"}
            ],
            "reasoning": "RFP uses technical language extensively..."
        }
    """
    # 1. Count signal keyword matches
    signal_counts = {persona: 0 for persona in PERSONA_SIGNALS}
    signal_evidence = {persona: [] for persona in PERSONA_SIGNALS}

    rfp_lower = rfp_text.lower()
    for persona, keywords in PERSONA_SIGNALS.items():
        for keyword in keywords:
            count = rfp_lower.count(keyword.lower())
            if count > 0:
                signal_counts[persona] += count
                signal_evidence[persona].append(f"'{keyword}' found {count}x")

    # 2. Analyze analyst signals
    budget_signals = analyst_result.get("budget_signals", {})
    timeline_signals = analyst_result.get("timeline_signals", {})

    if budget_signals.get("detected"):
        signal_counts["budget_focused"] += 5
        signal_evidence["budget_focused"].append("Budget signals in RFP")

    # 3. Use LLM for nuanced detection
    # ... LLM call for complex cases ...

    # 4. Determine winner
    max_persona = max(signal_counts, key=signal_counts.get)
    total_signals = sum(signal_counts.values())
    confidence = signal_counts[max_persona] / total_signals if total_signals > 0 else 0.5

    return {
        "persona": max_persona,
        "confidence": round(confidence, 2),
        "signals": [
            {"type": p, "evidence": e[:3]}  # Top 3 evidence per persona
            for p, e in signal_evidence.items() if e
        ],
        "reasoning": f"Detected {max_persona} persona based on keyword analysis"
    }


def get_effective_persona(client: dict) -> str:
    """Get the effective persona (override or detected)."""
    return client.get("persona_override") or client.get("detected_persona") or "balanced"
```

### 1.4 Persona-Aware Prompt Sections

Add to each agent prompt:

```
## Communication Style Adaptation

Based on the client persona, adapt your communication:

**If TECHNICAL persona:**
- Use precise technical terminology
- Reference specific protocols, patterns, and standards
- Include architecture diagrams and data flow descriptions
- Ask detailed clarification questions about technical preferences
- Example: "Should the authentication layer support SAML 2.0, OAuth2 with PKCE, or both?"

**If NON_TECHNICAL persona:**
- Use plain language, avoid jargon
- Focus on business outcomes and user benefits
- Use analogies to explain technical concepts
- Ask simple, concrete questions with examples
- Example: "Do users need to log in with their company accounts, or can they create new accounts with email?"

**If BUDGET_FOCUSED persona:**
- Emphasize cost implications of each requirement
- Quantify impact of features on timeline and budget
- Flag features that significantly impact cost
- Ask clarification about must-have vs nice-to-have
- Example: "Is real-time sync a must-have (adds ~$15k), or would hourly updates work for your MVP?"
```

### 1.5 Persona API Endpoints

**Note:** These endpoints extend the `/api/routes/clients.py` created in Phase 1.

```python
# Add to /api/routes/clients.py

@router.get("/api/clients/{client_id}/persona")
async def get_persona(
    client_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get detected persona with signals."""
    client = await get_client_by_id(client_id, db)
    return {
        "detected_persona": client.detected_persona,
        "persona_override": client.persona_override,
        "effective_persona": get_effective_persona(client),
        "persona_signals": client.persona_signals
    }


@router.patch("/api/clients/{client_id}/persona")
async def override_persona(
    client_id: str,
    body: PersonaOverrideRequest,
    db: AsyncSession = Depends(get_db)
):
    """Presales overrides detected persona."""
    client = await get_client_by_id(client_id, db)
    client.persona_override = body.persona
    await db.commit()
    return {
        "status": "updated",
        "effective_persona": body.persona,
        "reason": body.reason
    }


# Add to schemas.py
class PersonaOverrideRequest(BaseModel):
    persona: str  # technical, non_technical, budget_focused
    reason: str | None = None
```

---

## 2. API-Based Phase Transitions

### 2.1 Current vs New Flow

**Current Flow (Automatic):** `/api/services/agents/orchestrator.py`
- Single `run_analysis()` function
- Runs all 3 agents sequentially without pause
- No intermediate result storage
- No human feedback injection

```
POST /api/session/{id}/start-analysis
  → Analyst runs
  → Architect runs
  → Estimator runs
  → phase_complete
```

**New Flow (Human-in-the-Loop):** Refactored orchestrator with separate functions
```
POST /api/session/{id}/run-analyst
  → Analyst runs, SSE streams
  → Phase pauses

GET /api/session/{id}/analyst-review
  → Returns ambiguities, missing info, ask-backs

POST /api/session/{id}/approve-analyst
  → Submit clarifications/feedback

POST /api/session/{id}/run-architect
  → Architect runs with feedback, SSE streams
  → Phase pauses

GET /api/session/{id}/architect-review
  → Returns tech stack choices, module breakdown

POST /api/session/{id}/approve-architect
  → Submit tech preferences/adjustments

POST /api/session/{id}/run-estimator
  → Estimator runs to completion
  → phase_complete
```

### 2.2 Refactored Orchestrator

```python
# /api/services/agents/orchestrator.py

_analysis_events: dict[str, list[dict]] = {}
_phase_status: dict[str, str] = {}  # session_id -> current_phase


def get_phase_status(session_id: str) -> str:
    return _phase_status.get(session_id, "not_started")


async def run_analyst_phase(session_id: str) -> None:
    """Run only the Analyst agent. Pauses after completion for human review."""
    _phase_status[session_id] = "analyst_running"
    events = []
    _analysis_events[session_id] = events

    # Load RFP from DB
    async with async_session() as db:
        proposal = await get_proposal(session_id, db)
        rfp_text = proposal.rfp_text
        interventions = []  # Get any preset interventions

    # Run analyst
    analyst_result = {}
    async for evt in run_analyst(rfp_text, interventions):
        events.append(evt)
        if evt.get("event") == "agent_done":
            analyst_result = evt.get("result", {})

    # Save intermediate result
    async with async_session() as db:
        proposal = await get_proposal(session_id, db)
        proposal.analyst_result = analyst_result
        proposal.current_phase = "analyst_review"
        await db.commit()

    # Emit phase pause event
    events.append({
        "event": "phase_pause",
        "phase": "analyst",
        "requires_review": True,
        "review_items": {
            "ambiguities": analyst_result.get("ambiguities", []),
            "risks": analyst_result.get("risks", []),
            "missing_info": _detect_missing_info(analyst_result)
        }
    })

    _phase_status[session_id] = "analyst_review"


async def run_architect_phase(
    session_id: str,
    human_feedback: dict | None = None
) -> None:
    """Run Architect after human approves analyst output."""
    _phase_status[session_id] = "architect_running"
    events = _analysis_events.get(session_id, [])

    # Load analyst result + feedback
    async with async_session() as db:
        proposal = await get_proposal(session_id, db)
        analyst_result = proposal.analyst_result
        rfp_text = proposal.rfp_text

        # Apply human feedback
        if human_feedback:
            analyst_result = _apply_analyst_feedback(analyst_result, human_feedback)
            proposal.human_feedback = proposal.human_feedback or []
            proposal.human_feedback.append({
                "phase": "analyst",
                "feedback": human_feedback,
                "timestamp": datetime.utcnow().isoformat()
            })
            await db.commit()

    events.append({
        "event": "phase_continue",
        "phase": "architect",
        "status": "Starting architecture design...",
        "feedback_applied": bool(human_feedback)
    })

    # Run architect
    architect_result = {}
    async for evt in run_architect(rfp_text, analyst_result, []):
        events.append(evt)
        if evt.get("event") == "agent_done":
            architect_result = evt.get("result", {})

    # Save intermediate result
    async with async_session() as db:
        proposal = await get_proposal(session_id, db)
        proposal.architect_result = architect_result
        proposal.current_phase = "architect_review"
        await db.commit()

    # Emit phase pause
    events.append({
        "event": "phase_pause",
        "phase": "architect",
        "requires_review": True,
        "review_items": {
            "tech_stack": architect_result.get("tech_stack", {}),
            "modules": architect_result.get("modules", []),
            "decisions_to_confirm": _extract_key_decisions(architect_result)
        }
    })

    _phase_status[session_id] = "architect_review"


async def run_estimator_phase(
    session_id: str,
    human_feedback: dict | None = None
) -> None:
    """Run Estimator to completion (no pause needed)."""
    _phase_status[session_id] = "estimator_running"
    events = _analysis_events.get(session_id, [])

    # Load previous results + feedback
    async with async_session() as db:
        proposal = await get_proposal(session_id, db)
        analyst_result = proposal.analyst_result
        architect_result = proposal.architect_result
        rfp_text = proposal.rfp_text

        # Apply human feedback
        if human_feedback:
            architect_result = _apply_architect_feedback(architect_result, human_feedback)
            proposal.human_feedback = proposal.human_feedback or []
            proposal.human_feedback.append({
                "phase": "architect",
                "feedback": human_feedback,
                "timestamp": datetime.utcnow().isoformat()
            })
            await db.commit()

    events.append({
        "event": "phase_continue",
        "phase": "estimator",
        "status": "Calculating estimates...",
        "feedback_applied": bool(human_feedback)
    })

    # Run estimator
    estimator_result = {}
    async for evt in run_estimator(rfp_text, analyst_result, architect_result, []):
        events.append(evt)
        if evt.get("event") == "agent_done":
            estimator_result = evt.get("result", {})

    # Save final state to AnalysisState
    async with async_session() as db:
        proposal = await get_proposal(session_id, db)
        proposal.status = "analyzed"
        proposal.current_phase = "complete"

        # Upsert AnalysisState
        state = await get_or_create_analysis_state(session_id, db)
        state.requirements = analyst_result.get("requirements", [])
        state.risks = analyst_result.get("risks", [])
        state.tech_stack = architect_result.get("tech_stack", {})
        state.modules = architect_result.get("modules", [])
        state.strategies = estimator_result.get("strategies", {})
        state.confidence_scores = estimator_result.get("confidence_scores", {})
        state.agent_messages = [
            {"agent": "analyst", "result": analyst_result},
            {"agent": "architect", "result": architect_result},
            {"agent": "estimator", "result": estimator_result},
        ]
        await db.commit()

    events.append({
        "event": "phase_complete",
        "phase": "war_room",
        "strategies_ready": True
    })

    _phase_status[session_id] = "complete"


def _apply_analyst_feedback(result: dict, feedback: dict) -> dict:
    """Apply human feedback to analyst result."""
    # Add clarifications to confirmed assumptions
    for clarification in feedback.get("clarifications", []):
        result.setdefault("confirmed_assumptions", []).append(clarification)

    # Add missing requirements
    for req in feedback.get("missing_requirements", []):
        result["requirements"].append({
            "id": f"REQ-{len(result['requirements']) + 1:03d}",
            "description": req,
            "type": "functional",
            "source": "human_feedback",
            "priority_hint": "should"
        })

    return result


def _apply_architect_feedback(result: dict, feedback: dict) -> dict:
    """Apply human feedback to architect result."""
    # Override tech stack choices
    if feedback.get("tech_stack_overrides"):
        result["tech_stack"].update(feedback["tech_stack_overrides"])

    # Apply module adjustments
    for adj in feedback.get("module_adjustments", []):
        # Find and update module
        pass

    return result
```

### 2.3 Phase Control API Endpoints

```python
# Add to /api/routes/session.py

@router.post("/api/session/{session_id}/run-analyst")
async def run_analyst_endpoint(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Start analyst phase only."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase not in ("draft", "parsed"):
        raise HTTPException(400, "Invalid phase for starting analyst")

    asyncio.create_task(run_analyst_phase(session_id))
    return {"status": "started", "phase": "analyst"}


@router.get("/api/session/{session_id}/analyst-review")
async def get_analyst_review(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get analyst results for human review."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase != "analyst_review":
        raise HTTPException(400, "Analyst phase not complete")

    return {
        "phase": "analyst_review",
        "result": proposal.analyst_result,
        "review_items": {
            "ambiguities": proposal.analyst_result.get("ambiguities", []),
            "risks": [r for r in proposal.analyst_result.get("risks", []) if r.get("severity") == "high"],
            "requirements_count": len(proposal.analyst_result.get("requirements", []))
        }
    }


@router.post("/api/session/{session_id}/approve-analyst")
async def approve_analyst(
    session_id: str,
    body: AnalystFeedbackRequest,
    db: AsyncSession = Depends(get_db)
):
    """Submit human feedback and continue to Architect."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase != "analyst_review":
        raise HTTPException(400, "Not in analyst review phase")

    if body.proceed:
        asyncio.create_task(run_architect_phase(session_id, body.dict()))
        return {"status": "proceeding", "next_phase": "architect"}
    else:
        # Re-run analyst with feedback incorporated
        asyncio.create_task(run_analyst_phase(session_id))
        return {"status": "re-running", "phase": "analyst"}


@router.post("/api/session/{session_id}/run-architect")
async def run_architect_endpoint(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Start architect phase (if already approved analyst)."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase != "analyst_review":
        raise HTTPException(400, "Must complete analyst review first")

    asyncio.create_task(run_architect_phase(session_id))
    return {"status": "started", "phase": "architect"}


@router.get("/api/session/{session_id}/architect-review")
async def get_architect_review(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get architect results for human review."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase != "architect_review":
        raise HTTPException(400, "Architect phase not complete")

    return {
        "phase": "architect_review",
        "result": proposal.architect_result,
        "review_items": {
            "tech_stack": proposal.architect_result.get("tech_stack", {}),
            "modules_count": len(proposal.architect_result.get("modules", [])),
            "key_decisions": _extract_key_decisions(proposal.architect_result)
        }
    }


@router.post("/api/session/{session_id}/approve-architect")
async def approve_architect(
    session_id: str,
    body: ArchitectFeedbackRequest,
    db: AsyncSession = Depends(get_db)
):
    """Submit human feedback and continue to Estimator."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase != "architect_review":
        raise HTTPException(400, "Not in architect review phase")

    if body.proceed:
        asyncio.create_task(run_estimator_phase(session_id, body.dict()))
        return {"status": "proceeding", "next_phase": "estimator"}
    else:
        asyncio.create_task(run_architect_phase(session_id))
        return {"status": "re-running", "phase": "architect"}


@router.post("/api/session/{session_id}/run-estimator")
async def run_estimator_endpoint(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Run estimator to completion."""
    proposal = await get_proposal(session_id, db)
    if proposal.current_phase != "architect_review":
        raise HTTPException(400, "Must complete architect review first")

    asyncio.create_task(run_estimator_phase(session_id))
    return {"status": "started", "phase": "estimator"}
```

### 2.4 Request Schemas

```python
# Add to /api/models/schemas.py

class AnalystFeedbackRequest(BaseModel):
    clarifications: list[dict] = []  # [{question_id, answer}]
    missing_requirements: list[str] = []  # additional requirements to add
    requirement_corrections: list[dict] = []  # [{requirement_id, correction}]
    proceed: bool = True  # True to continue, False to re-run analyst


class ArchitectFeedbackRequest(BaseModel):
    tech_stack_overrides: dict | None = None  # {"frontend": "Vue.js"}
    module_adjustments: list[dict] = []  # [{module_id, adjustment}]
    additional_modules: list[dict] = []  # new modules to add
    proceed: bool = True
```

### 2.5 SSE Events for Phase Transitions

```json
// Phase pause after analyst
{
  "event": "phase_pause",
  "phase": "analyst",
  "requires_review": true,
  "review_items": {
    "ambiguities": [...],
    "high_risks": [...],
    "missing_info_detected": true
  }
}

// Human feedback applied
{
  "event": "human_feedback_applied",
  "phase": "analyst",
  "changes": {
    "clarifications_added": 3,
    "requirements_added": 2
  }
}

// Phase continuing
{
  "event": "phase_continue",
  "phase": "architect",
  "status": "Starting architecture design...",
  "feedback_applied": true
}

// Phase pause after architect
{
  "event": "phase_pause",
  "phase": "architect",
  "requires_review": true,
  "review_items": {
    "tech_stack": {...},
    "key_decisions": [...]
  }
}

// Final completion
{
  "event": "phase_complete",
  "phase": "war_room",
  "strategies_ready": true,
  "human_feedback_rounds": 2
}
```

---

## 3. Critical Files to Modify (Phase 2)

| File | Changes |
|------|---------|
| `/api/models/database.py` | Add persona fields to Client; add phase tracking to Proposal |
| `/api/models/schemas.py` | Add AnalystFeedbackRequest, ArchitectFeedbackRequest, PersonaOverrideRequest |
| `/api/services/persona_detector.py` | New file for AI persona detection |
| `/api/services/agents/orchestrator.py` | Refactor into run_analyst_phase, run_architect_phase, run_estimator_phase |
| `/api/routes/session.py` | Add phase control endpoints |
| `/api/routes/clients.py` | Add persona endpoints |
| `/api/prompts/analyst.txt` | Add persona-aware communication section |
| `/api/prompts/architect.txt` | Add persona-aware communication section |
| `/api/prompts/estimator.txt` | Add persona-aware communication section |

---

## 4. Implementation Sequence (Phase 2)

1. **Database Updates**
   - Add persona fields to Client table
   - Add phase tracking fields to Proposal table
   - Migrate existing data

2. **Persona Detection**
   - Create `/api/services/persona_detector.py`
   - Integrate with analyst output
   - Add persona API endpoints

3. **Orchestrator Refactor**
   - Split `run_analysis()` into three phase functions
   - Implement intermediate result storage
   - Add feedback application logic

4. **Phase Control API**
   - Add new endpoints to `/api/routes/session.py`
   - Implement SSE event updates
   - Add request validation

5. **Prompt Updates**
   - Add persona sections to all three prompts
   - Test with different persona scenarios

6. **Frontend Updates** (if applicable)
   - Update War Room UI for phase pauses
   - Add review/feedback forms
   - Show persona indicator

7. **Testing**
   - Test full human-in-the-loop flow
   - Test persona detection accuracy
   - Test feedback application
