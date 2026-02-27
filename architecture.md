# 🏆 PROPOSALFORGE — FINAL MERGED ARCHITECTURE
## "From Raw RFP to Interactive Experience in 5 Minutes"

---

## SYSTEM OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                        PROPOSALFORGE — SYSTEM MAP                           │
│                                                                             │
│  ┌─────────┐    ┌───────────┐    ┌───────────┐    ┌──────────────────────┐ │
│  │ PHASE 1 │───→│  PHASE 2  │───→│  PHASE 3  │───→│      PHASE 4        │ │
│  │ INTAKE & │    │  AGENT    │    │  TRIPLE   │    │  LIVING PROPOSAL    │ │
│  │ INTEL    │    │  WAR ROOM │    │  STRIKE   │    │  + PROTOTYPE        │ │
│  │          │    │           │    │           │    │  + ANALYTICS         │ │
│  │ ~30 sec  │    │  ~3 min   │    │  ~30 sec  │    │  Client self-serve  │ │
│  └─────────┘    └───────────┘    └───────────┘    └──────────────────────┘ │
│                                                                             │
│  INTERNAL (Presales Architect) ──────────────── EXTERNAL (Client) ─────── │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## PHASE 1: INTAKE & INTELLIGENCE

### What Happens:
Upload RFP + AI automatically researches the client's context before analysis begins.

### Architecture:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PHASE 1: INTAKE & INTELLIGENCE                                             │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  INPUT GATEWAY                                                      │   │
│  │                                                                     │   │
│  │  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐       │   │
│  │  │  📄 PDF   │  │  📧 Email │  │  📊 Excel │  │  📝 DOCX  │       │   │
│  │  │  PyMuPDF  │  │  parser   │  │  openpyxl │  │ python-docx│       │   │
│  │  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘       │   │
│  │        └───────────────┴───────────────┴───────────────┘             │   │
│  │                                │                                    │   │
│  │                                ▼                                    │   │
│  │                    ┌───────────────────────┐                        │   │
│  │                    │  NORMALIZER &          │                        │   │
│  │                    │  CLASSIFIER            │                        │   │
│  │                    │                        │                        │   │
│  │                    │  • Detect doc type      │                        │   │
│  │                    │  • Extract text + refs   │                        │   │
│  │                    │  • Identify sections     │                        │   │
│  │                    │  • Map page numbers      │                        │   │
│  │                    └───────────┬─────────────┘                        │   │
│  │                                │                                    │   │
│  └────────────────────────────────┼────────────────────────────────────┘   │
│                                   │                                        │
│  ┌────────────────────────────────┼────────────────────────────────────┐   │
│  │  COMPETITIVE INTELLIGENCE      │  (Runs in parallel with parsing)   │   │
│  │                                │                                    │   │
│  │                                ▼                                    │   │
│  │        ┌──────────────────────────────────────────┐                │   │
│  │        │  Extract client name / company from RFP   │                │   │
│  │        └────────────────────┬─────────────────────┘                │   │
│  │                             │                                      │   │
│  │              ┌──────────────┼──────────────┐                      │   │
│  │              ▼              ▼              ▼                      │   │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐              │   │
│  │  │ 🔍 Web       │ │ 💼 Job Post  │ │ 🏢 Industry  │              │   │
│  │  │ Search       │ │ Scanner      │ │ Brief        │              │   │
│  │  │              │ │              │ │              │              │   │
│  │  │ Client news, │ │ Tech stack   │ │ Compliance   │              │   │
│  │  │ funding,     │ │ hints from   │ │ landscape,   │              │   │
│  │  │ recent       │ │ hiring       │ │ competitor   │              │   │
│  │  │ activity     │ │ patterns     │ │ trends       │              │   │
│  │  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘              │   │
│  │         └────────────────┴────────────────┘                      │   │
│  │                          │                                        │   │
│  │                          ▼                                        │   │
│  │              ┌──────────────────────┐                             │   │
│  │              │  CLIENT INTEL BRIEF   │                             │   │
│  │              │  • Company context    │                             │   │
│  │              │  • Likely tech stack  │                             │   │
│  │              │  • Budget signals     │                             │   │
│  │              │  • Industry reqs      │                             │   │
│  │              └──────────┬───────────┘                             │   │
│  └─────────────────────────┼─────────────────────────────────────────┘   │
│                             │                                            │
│                             ▼                                            │
│               ┌──────────────────────────┐                               │
│               │  ENRICHED INPUT PACKAGE   │                               │
│               │  • Parsed RFP text        │                               │
│               │  • Page references         │                               │
│               │  • Client intel brief      │                               │
│               │  • Section classification  │                               │
│               └──────────────┬───────────┘                               │
│                              │                                            │
└──────────────────────────────┼────────────────────────────────────────────┘
                               │
                               ▼
                          TO PHASE 2
```

### API Endpoints:
```
POST  /api/upload                    Upload RFP document(s)
GET   /api/session/{id}/parse-status Parse progress (SSE stream)
GET   /api/session/{id}/intel        Client intelligence brief
```

### Tech:
- **Document Parsing**: PyMuPDF (PDF), python-docx (DOCX), openpyxl (Excel), email.parser
- **Competitive Intel**: OpenAI web search via function calling OR pre-scraped mock data for demo
- **Output**: Enriched input JSON passed to Phase 2

---

## PHASE 2: AGENT WAR ROOM

### What Happens:
3 specialized agents analyze the RFP sequentially but their reasoning is
streamed live to the UI as a "debate." User can intervene with preset buttons.

### Architecture:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PHASE 2: AGENT WAR ROOM (Visible to presales user via SSE stream)         │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    LANGGRAPH STATE MACHINE                          │   │
│  │                                                                     │   │
│  │  State: {                                                           │   │
│  │    rfp_text, client_intel, requirements, tech_stack,                │   │
│  │    modules, estimates, risks, assumptions, ask_backs,               │   │
│  │    user_interventions, confidence_scores, prototype_config          │   │
│  │  }                                                                  │   │
│  │                                                                     │   │
│  │  ┌──────────────────────────────────────────────────────────────┐   │   │
│  │  │                                                              │   │   │
│  │  │   ┌─────────────────────┐                                   │   │   │
│  │  │   │  🔬 AGENT 1         │     STREAM TO UI:                 │   │   │
│  │  │   │  THE ANALYST        │     ┌──────────────────────────┐  │   │   │
│  │  │   │                     │     │ "Extracting requirements  │  │   │   │
│  │  │   │  INPUT:             │────→│  from pages 3-12...       │  │   │   │
│  │  │   │  • Enriched RFP     │     │  Found 28 functional +   │  │   │   │
│  │  │   │  • Client Intel     │     │  6 non-functional reqs.  │  │   │   │
│  │  │   │                     │     │  ⚠️ GDPR mentioned pg 31 │  │   │   │
│  │  │   │  EXTRACTS:          │     │  but no data residency   │  │   │   │
│  │  │   │  • Functional reqs  │     │  specified."              │  │   │   │
│  │  │   │  • Non-functional   │     └──────────────────────────┘  │   │   │
│  │  │   │  • Compliance needs │                                   │   │   │
│  │  │   │  • Budget signals   │                                   │   │   │
│  │  │   │  • Timeline expects │                                   │   │   │
│  │  │   │  • Ambiguities      │                                   │   │   │
│  │  │   │  • Contradictions   │                                   │   │   │
│  │  │   │                     │                                   │   │   │
│  │  │   │  FLAGS:             │                                   │   │   │
│  │  │   │  • Critical unknowns│──→ ASK-BACK ENGINE               │   │   │
│  │  │   │  • Missing info     │    (preset buttons shown to user) │   │   │
│  │  │   │  • Unrealistic asks │                                   │   │   │
│  │  │   └─────────┬───────────┘                                   │   │   │
│  │  │             │                                               │   │   │
│  │  │             │  Enriched Requirements                        │   │   │
│  │  │             │  + Confirmed Assumptions                      │   │   │
│  │  │             ▼                                               │   │   │
│  │  │   ┌─────────────────────┐                                   │   │   │
│  │  │   │  🏗️ AGENT 2         │     STREAM TO UI:                 │   │   │
│  │  │   │  THE ARCHITECT      │     ┌──────────────────────────┐  │   │   │
│  │  │   │                     │     │ "Given the offline-first  │  │   │   │
│  │  │   │  INPUT:             │────→│  requirement and the      │  │   │   │
│  │  │   │  • Requirements     │     │  client's Node.js stack   │  │   │   │
│  │  │   │  • Client Intel     │     │  (detected from job       │  │   │   │
│  │  │   │  • Internal Tech    │     │  posts), I recommend      │  │   │   │
│  │  │   │    Knowledge        │     │  React Native + Express." │  │   │   │
│  │  │   │  • Available Stack  │     └──────────────────────────┘  │   │   │
│  │  │   │                     │                                   │   │   │
│  │  │   │  DECIDES:           │                                   │   │   │
│  │  │   │  • Tech stack +     │                                   │   │   │
│  │  │   │    reasoning        │──→ INTERNAL KNOWLEDGE BASE        │   │   │
│  │  │   │  • System arch      │    (Company stack: React, Node,   │   │   │
│  │  │   │  • Module breakdown │     AWS, Python, PostgreSQL)      │   │   │
│  │  │   │  • Integration      │                                   │   │   │
│  │  │   │    patterns         │──→ PROTOTYPE MAPPER               │   │   │
│  │  │   │  • Module → Screen  │    (Maps modules to templates)    │   │   │
│  │  │   │    template mapping │                                   │   │   │
│  │  │   └─────────┬───────────┘                                   │   │   │
│  │  │             │                                               │   │   │
│  │  │             │  Architecture + Modules + Template Mapping     │   │   │
│  │  │             ▼                                               │   │   │
│  │  │   ┌─────────────────────┐                                   │   │   │
│  │  │   │  💰 AGENT 3         │     STREAM TO UI:                 │   │   │
│  │  │   │  THE ESTIMATOR      │     ┌──────────────────────────┐  │   │   │
│  │  │   │                     │     │ "Authentication module:   │  │   │   │
│  │  │   │  INPUT:             │────→│  40-55 hours. Booking is  │  │   │   │
│  │  │   │  • Module breakdown │     │  the largest at 80-120h   │  │   │   │
│  │  │   │  • Architecture     │     │  due to package + single  │  │   │   │
│  │  │   │  • Pricing Rules    │     │  session complexity.      │  │   │   │
│  │  │   │  • Anti-bloat rules │     │  Confidence: 78%"         │  │   │   │
│  │  │   │                     │     └──────────────────────────┘  │   │   │
│  │  │   │  CALCULATES:        │                                   │   │   │
│  │  │   │  • Hours per module │                                   │   │   │
│  │  │   │  • Team composition │──→ PRICING RULES                  │   │   │
│  │  │   │  • Cost breakdown   │    (Rate cards, PM overhead %,    │   │   │
│  │  │   │  • Risk buffers     │     QA overhead %, buffer %)      │   │   │
│  │  │   │  • MoSCoW priority  │                                   │   │   │
│  │  │   │  • Confidence score │                                   │   │   │
│  │  │   │    per estimate     │                                   │   │   │
│  │  │   │                     │                                   │   │   │
│  │  │   │  GENERATES:         │                                   │   │   │
│  │  │   │  • 3 strategies     │                                   │   │   │
│  │  │   │    (Con/Bal/Agg)    │                                   │   │   │
│  │  │   └─────────┬───────────┘                                   │   │   │
│  │  │             │                                               │   │   │
│  │  └─────────────┼───────────────────────────────────────────────┘   │   │
│  │                │                                                   │   │
│  │    ┌───────────┼────────────────────────────────────┐              │   │
│  │    │  🕹️ USER INTERVENTION (available throughout)    │              │   │
│  │    │                                                │              │   │
│  │    │  Preset Buttons:                               │              │   │
│  │    │  [🎯 Optimize for MVP] [💰 Reduce Cost]        │              │   │
│  │    │  [📱 Mobile-First]     [⚡ Prioritize Speed]    │              │   │
│  │    │  [🔒 Security-First]   [🌐 Offline Support]    │              │   │
│  │    │                                                │              │   │
│  │    │  Effect: Injects constraint into current/next  │              │   │
│  │    │  agent's context. Agent adapts in real-time.   │              │   │
│  │    └────────────────────────────────────────────────┘              │   │
│  │                │                                                   │   │
│  └────────────────┼───────────────────────────────────────────────────┘   │
│                   │                                                       │
│                   ▼                                                       │
│     ┌───────────────────────────────────┐                                 │
│     │  AGENT SWARM OUTPUT               │                                 │
│     │                                   │                                 │
│     │  • requirements[]                 │                                 │
│     │  • tech_stack{}                   │                                 │
│     │  • modules[] with features[]      │                                 │
│     │  • estimates{} (3 strategies)     │                                 │
│     │  • risks[]                        │                                 │
│     │  • assumptions[]                  │                                 │
│     │  • confidence_scores{}            │                                 │
│     │  • prototype_config{}             │                                 │
│     │  • client_intel{}                 │                                 │
│     └───────────────┬───────────────────┘                                 │
│                     │                                                     │
└─────────────────────┼─────────────────────────────────────────────────────┘
                      │
                      ▼
                 TO PHASE 3
```

### LangGraph State Machine:

```python
# LangGraph State Definition
class ProposalState(TypedDict):
    # Input
    rfp_text: str
    rfp_pages: list[dict]              # {page_num, text, section_type}
    client_intel: dict                  # competitive intelligence brief
    
    # Agent 1 Output (Analyst)
    requirements: list[dict]            # {id, type, description, page_ref, priority}
    compliance_needs: list[str]         # GDPR, HIPAA, SOC2, etc.
    ambiguities: list[dict]             # {description, page_ref, resolution}
    contradictions: list[dict]          # {item_a, item_b, page_refs}
    budget_signals: dict                # {detected, range, confidence}
    timeline_signals: dict              # {detected, range, confidence}
    
    # Ask-Back Resolutions
    user_interventions: list[dict]      # {type, message, timestamp}
    confirmed_assumptions: list[dict]   # {assumption, confirmed_by}
    
    # Agent 2 Output (Architect)
    tech_stack: dict                    # {frontend, backend, db, infra, reasoning}
    modules: list[dict]                 # {id, name, features[], locked, phase}
    architecture_notes: str             # High-level architecture description
    integration_patterns: list[dict]    # {system, pattern, notes}
    prototype_mapping: list[dict]       # {module_id, template_id, props}
    
    # Agent 3 Output (Estimator)
    strategies: dict                    # {conservative, balanced, aggressive}
    #   Each: {total_cost, timeline_weeks, team_size, module_estimates[]}
    feature_estimates: list[dict]       # {feature_id, hours_min, hours_max, confidence}
    cost_breakdown: dict                # {dev, qa, pm, design, buffer}
    confidence_scores: dict             # {requirements, tech_stack, estimates, overall}
    risks: list[dict]                   # {severity, description, mitigation, page_ref}
    
    # Living Proposal Data
    feature_dependencies: dict          # {feature_id: {requires, conflicts, impact}}
    impact_notes: dict                  # {feature_id: {if_removed, if_added}}
    prototype_config: dict              # {screens[], navigation, theme}
    
    # Phase tracking
    current_phase: str
    agent_messages: list[dict]          # SSE stream log

# LangGraph Flow
INTAKE → ANALYZE → ASK_BACK → ARCHITECT → ESTIMATE → GENERATE_STRATEGIES → 
GENERATE_LIVING_PROPOSAL → GENERATE_PROTOTYPE → COMPLETE
```

### SSE Event Stream Format:

```jsonc
// Agent starts
{"event": "agent_start", "agent": "analyst", "status": "Analyzing RFP requirements..."}

// Agent streams reasoning
{"event": "agent_stream", "agent": "analyst", "chunk": "Found 28 functional requirements across 6 modules. "}

// Agent flags something
{"event": "agent_flag", "agent": "analyst", "type": "risk", "severity": "high",
 "message": "GDPR mentioned on page 31 but data residency not specified",
 "page_ref": 31}

// Agent flags ambiguity (triggers ask-back UI)
{"event": "ask_back", "agent": "analyst", "question": "RFP says 'standard authentication' — which do you want to assume?",
 "options": ["OAuth2 + Phone OTP", "SAML/SSO", "Email + Password only"]}

// User intervenes
{"event": "intervention", "type": "preset", "value": "optimize_mvp"}

// Agent adapts
{"event": "agent_adapt", "agent": "estimator", 
 "message": "Reclassifying 4 features from Must Have to Phase 2. Estimated savings: $36K, 4 weeks."}

// Confidence update
{"event": "confidence_update", "scores": {"requirements": 0.92, "tech_stack": 0.78, "estimates": 0.65}}

// Phase complete
{"event": "phase_complete", "phase": "war_room", "strategies_ready": 3}
```

### API Endpoints:
```
POST  /api/session/{id}/start-analysis   Start agent war room
GET   /api/session/{id}/stream           SSE stream of agent debate
POST  /api/session/{id}/intervene        User preset intervention
POST  /api/session/{id}/ask-back         User answers ask-back question
GET   /api/session/{id}/state            Current analysis state
```

---

## PHASE 3: TRIPLE STRIKE — Strategy Generation

### What Happens:
Estimator generates 3 proposal strategies. User reviews them with a
confidence radar, then selects one (or Balanced by default) for the
Living Proposal.

### Architecture:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PHASE 3: TRIPLE STRIKE                                                     │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  STRATEGY COMPARISON VIEW (Internal — Presales Dashboard)           │   │
│  │                                                                     │   │
│  │  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐      │   │
│  │  │ 🛡️ CONSERVATIVE  │ │ ⚖️ BALANCED     │ │ 🚀 AGGRESSIVE   │      │   │
│  │  │                 │ │  (Recommended)  │ │                 │      │   │
│  │  │ $280,000        │ │ $215,000        │ │ $165,000        │      │   │
│  │  │ 26 weeks        │ │ 20 weeks        │ │ 16 weeks        │      │   │
│  │  │ 8-person team   │ │ 6-person team   │ │ 5-person team   │      │   │
│  │  │                 │ │                 │ │                 │      │   │
│  │  │ Proven stack    │ │ Optimal cost-   │ │ Lean team,      │      │   │
│  │  │ Extra buffers   │ │ to-risk ratio   │ │ cutting edge    │      │   │
│  │  │ Lower risk      │ │                 │ │ Higher risk     │      │   │
│  │  │                 │ │                 │ │                 │      │   │
│  │  │ Must Have only  │ │ Must + Should   │ │ All features    │      │   │
│  │  │ Phase 1 scope   │ │ Phased delivery │ │ Parallel tracks │      │   │
│  │  │                 │ │                 │ │                 │      │   │
│  │  │ [Select]        │ │ [✅ Selected]   │ │ [Select]        │      │   │
│  │  └─────────────────┘ └─────────────────┘ └─────────────────┘      │   │
│  │                                                                     │   │
│  │  ┌─────────────────────────────────────────────────────────┐       │   │
│  │  │  📊 CONFIDENCE RADAR                                     │       │   │
│  │  │                                                          │       │   │
│  │  │       Requirements  ████████████░░  92% 🟢               │       │   │
│  │  │       Tech Stack    █████████░░░░░  78% 🟡               │       │   │
│  │  │       Estimates     ████████░░░░░░  65% 🟡               │       │   │
│  │  │       Timeline      ███████░░░░░░░  58% 🔴               │       │   │
│  │  │       Overall       █████████░░░░░  73% 🟡               │       │   │
│  │  │                                                          │       │   │
│  │  │  🔴 = Needs senior review   🟡 = Some uncertainty        │       │   │
│  │  │  🟢 = High confidence                                    │       │   │
│  │  └─────────────────────────────────────────────────────────┘       │   │
│  │                                                                     │   │
│  │  Actions:                                                           │   │
│  │  ┌───────────────────┐  ┌────────────────────────────────────┐     │   │
│  │  │ 📝 Edit Before    │  │ 🔗 Generate Living Proposal        │     │   │
│  │  │    Sharing         │  │    (for selected strategy)         │     │   │
│  │  └───────────────────┘  └────────────────────────────────────┘     │   │
│  │                                                                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  On "Generate Living Proposal":                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  LIVING PROPOSAL GENERATOR                                          │   │
│  │                                                                     │   │
│  │  Takes selected strategy + generates:                               │   │
│  │  1. Feature dependency tree (what's toggleable, what's locked)      │   │
│  │  2. Impact notes per toggleable feature (LLM-generated)             │   │
│  │  3. Prototype config JSON (module → screen template mapping)        │   │
│  │  4. Initial cost/timeline baseline                                  │   │
│  │  5. Discussion AI context (full proposal knowledge)                 │   │
│  │  6. Shareable slug + link                                           │   │
│  │                                                                     │   │
│  │  Output: Living Proposal ready at /p/{slug}                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### API Endpoints:
```
GET   /api/session/{id}/strategies       Get 3 strategies with confidence
POST  /api/session/{id}/select-strategy  Select strategy for Living Proposal
POST  /api/session/{id}/generate-living  Generate Living Proposal + prototype
GET   /api/session/{id}/share-link       Get shareable link
```

---

## PHASE 4: LIVING PROPOSAL + PROTOTYPE + ANALYTICS

### What Happens:
Client receives a link. They see an interactive proposal where they
can toggle features, explore a clickable prototype, and ask AI questions.
Presales team sees real-time analytics on client behavior.

### Architecture:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PHASE 4: LIVING PROPOSAL                                                   │
│                                                                             │
│  ════════════════════════════════════════════════════════════════════════   │
│  CLIENT VIEW: /p/{slug} (Public — No login required)                        │
│  ════════════════════════════════════════════════════════════════════════   │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                                                                     │   │
│  │  ┌──────────────────────┐          ┌──────────────────────────┐    │   │
│  │  │  SCOPE CONFIGURATOR   │          │  LIVE DASHBOARD          │    │   │
│  │  │  (Left Panel)         │          │  (Right Panel, Top)      │    │   │
│  │  │                       │          │                          │    │   │
│  │  │  🔐 Auth          [✅]│ ──sync─→ │  💰 $198,200             │    │   │
│  │  │  ├ Phone OTP      🔒  │          │     ▼$16,800 from $215K │    │   │
│  │  │  ├ Google OAuth   🔒  │          │                          │    │   │
│  │  │  └ Biometric      [  ]│          │  📅 18 weeks             │    │   │
│  │  │                       │          │     ▼4 wks from 22       │    │   │
│  │  │  🔍 Discovery     [✅]│          │                          │    │   │
│  │  │  ├ Search+Filter  🔒  │          │  👥 Team: 6              │    │   │
│  │  │  ├ Map View       [✅]│          │                          │    │   │
│  │  │  └ AI Matching    [  ]│          │  📊 Phase 1: $142K/12wk │    │   │
│  │  │                       │          │     Phase 2: $56K/6wk   │    │   │
│  │  │  📅 Booking       [✅]│          │                          │    │   │
│  │  │  💳 Payments      [✅]│          └──────────────────────────┘    │   │
│  │  │  🔔 Notifications [✅]│                                          │   │
│  │  │  🛡️ Admin Panel   [✅]│          ┌──────────────────────────┐    │   │
│  │  │                       │          │  LIVE PROTOTYPE           │    │   │
│  │  │  TOGGLE EVENT:        │          │  (Right Panel, Bottom)    │    │   │
│  │  │  Client toggles OFF   │          │                          │    │   │
│  │  │  "Map View" ──────────┼──sync──→ │  ┌──────────────────┐   │    │   │
│  │  │                       │          │  │  ┌────────────┐  │   │    │   │
│  │  │  ⚡ IMPACT NOTE:      │          │  │  │            │  │   │    │   │
│  │  │  ┌──────────────────┐ │          │  │  │  JFIT      │  │   │    │   │
│  │  │  │ "Removing Map    │ │          │  │  │  Health    │  │   │    │   │
│  │  │  │ View means users │ │          │  │  │            │  │   │    │   │
│  │  │  │ search by name   │ │          │  │  │ [Search]   │  │   │    │   │
│  │  │  │ only. 40% prefer │ │          │  │  │            │  │   │    │   │
│  │  │  │ location-based   │ │          │  │  │ 🏠🔍📅👤   │  │   │    │   │
│  │  │  │ discovery."      │ │          │  │  └────────────┘  │   │    │   │
│  │  │  └──────────────────┘ │          │  └──────────────────┘   │    │   │
│  │  │                       │          │                          │    │   │
│  │  └──────────────────────┘          │  Map screen REMOVED      │    │   │
│  │                                     │  from navigation         │    │   │
│  │                                     │  Click through remaining │    │   │
│  │                                     │  screens: Splash → Login │    │   │
│  │                                     │  → Home → Search → Book  │    │   │
│  │                                     │  → Pay                   │    │   │
│  │                                     └──────────────────────────┘    │   │
│  │                                                                     │   │
│  │  ┌──────────────────────────────────────────────────────────────┐  │   │
│  │  │  💬 DISCUSSION THREAD (Bottom Panel)                         │  │   │
│  │  │                                                              │  │   │
│  │  │  Client: "Can we use Adyen instead of Stripe?"               │  │   │
│  │  │                                                              │  │   │
│  │  │  🤖 AI: "Switching to Adyen adds ~1.5 weeks for custom      │  │   │
│  │  │  integration. However, it saves ~1.2% on transaction fees    │  │   │
│  │  │  at your expected volume. Want me to recalculate?"           │  │   │
│  │  │                                                              │  │   │
│  │  │  [Type your question...]                         [Send]      │  │   │
│  │  └──────────────────────────────────────────────────────────────┘  │   │
│  │                                                                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ════════════════════════════════════════════════════════════════════════   │
│  ANALYTICS VIEW: /proposals/{id}/analytics (Private — Presales only)        │
│  ════════════════════════════════════════════════════════════════════════   │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                                                                     │   │
│  │  👁️ Views: 7  |  ⏱️ Total Time: 23 min  |  Last: 12 min ago       │   │
│  │                                                                     │   │
│  │  ┌─────────────────────────────┐  ┌─────────────────────────────┐  │   │
│  │  │  🌡️ ENGAGEMENT HEATMAP      │  │  🔄 TOGGLE HISTORY          │  │   │
│  │  │                             │  │                             │  │   │
│  │  │  💳 Payments     6:30 🔥    │  │  14:23 OFF AI Matching      │  │   │
│  │  │  📅 Booking      4:15       │  │  14:25 OFF Tabby BNPL       │  │   │
│  │  │  🛡️ Admin        3:45       │  │  14:26 OFF Duo Sessions     │  │   │
│  │  │  🔍 Discovery    2:20       │  │  14:28 ON  WhatsApp         │  │   │
│  │  │  🔐 Auth         1:10       │  │  14:31 OFF SMS              │  │   │
│  │  │  🔔 Notif        0:45       │  │  14:31 ON  WhatsApp         │  │   │
│  │  └─────────────────────────────┘  └─────────────────────────────┘  │   │
│  │                                                                     │   │
│  │  ┌──────────────────────────────────────────────────────────────┐  │   │
│  │  │  🤖 AI INSIGHT                                                │  │   │
│  │  │                                                              │  │   │
│  │  │  "Client is cost-conscious but values direct communication.  │  │   │
│  │  │   Spent most time on Payments (6:30) — likely their #1      │  │   │
│  │  │   concern. Toggled off AI features and BNPL, toggled ON     │  │   │
│  │  │   WhatsApp. Asked about Adyen — they have an existing       │  │   │
│  │  │   payment provider.                                          │  │   │
│  │  │                                                              │  │   │
│  │  │   Recommendation: Prepare payment migration options for the  │  │   │
│  │  │   call. Lead with WhatsApp integration as a differentiator.  │  │   │
│  │  │   Consider offering Adyen as a custom integration add-on."   │  │   │
│  │  └──────────────────────────────────────────────────────────────┘  │   │
│  │                                                                     │   │
│  │  ┌──────────────────┐  ┌────────────────────────────────────────┐  │   │
│  │  │ 📄 Export Client's│  │ 📧 Send Follow-up Based on Engagement │  │   │
│  │  │ Configuration PDF │  │                                        │  │   │
│  │  └──────────────────┘  └────────────────────────────────────────┘  │   │
│  │                                                                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Prototype Engine:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PROTOTYPE ENGINE                                                           │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  TEMPLATE LIBRARY (Pre-built React + TailwindCSS components)         │  │
│  │                                                                      │  │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐            │  │
│  │  │Splash  │ │Login   │ │SignUp  │ │Onboard │ │Home    │            │  │
│  │  │Screen  │ │Screen  │ │Form   │ │Steps   │ │Dash   │            │  │
│  │  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘            │  │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐            │  │
│  │  │Search  │ │Map     │ │Detail  │ │Booking │ │Payment │            │  │
│  │  │+Filter │ │View    │ │Profile │ │Flow    │ │Screen  │            │  │
│  │  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘            │  │
│  │  ┌────────┐ ┌────────┐                                              │  │
│  │  │Chat    │ │Profile │   Each template:                              │  │
│  │  │Thread  │ │Edit    │   • React component + TailwindCSS             │  │
│  │  └────────┘ └────────┘   • Accepts props (labels, theme, fields)     │  │
│  │                           • Populated with realistic placeholder data │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  PROTOTYPE RENDERER                                                   │  │
│  │                                                                      │  │
│  │  Input: prototype_config JSON (from Agent 2 + toggle state)          │  │
│  │                                                                      │  │
│  │  ┌────────────────────────────────────────────────────────────────┐  │  │
│  │  │  PhoneFrame (375×812px CSS wrapper)                            │  │  │
│  │  │  ┌────────────────────────────────────────────────────────┐    │  │  │
│  │  │  │  NavigationProvider (manages screen stack)              │    │  │  │
│  │  │  │  ┌──────────────────────────────────────────────────┐  │    │  │  │
│  │  │  │  │  CurrentScreen = templates[config.screens[active]]│  │    │  │  │
│  │  │  │  │  Props = config.screens[active].props             │  │    │  │  │
│  │  │  │  │  Theme = config.theme                             │  │    │  │  │
│  │  │  │  └──────────────────────────────────────────────────┘  │    │  │  │
│  │  │  │  ┌──────────────────────────────────────────────────┐  │    │  │  │
│  │  │  │  │  BottomTabNav (if mobile app type)                │  │    │  │  │
│  │  │  │  └──────────────────────────────────────────────────┘  │    │  │  │
│  │  │  └────────────────────────────────────────────────────────┘    │  │  │
│  │  └────────────────────────────────────────────────────────────────┘  │  │
│  │                                                                      │  │
│  │  Toggle Sync:                                                        │  │
│  │  Client toggles OFF "Map View" → WebSocket event →                   │  │
│  │  Remove map_view screen from config.screens →                        │  │
│  │  PrototypeRenderer re-renders without map screen                     │  │
│  │  Toggle it back ON → screen reappears in navigation                  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Real-Time Sync Architecture:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  REAL-TIME COMMUNICATION LAYER                                              │
│                                                                             │
│  ┌─────────────────┐         ┌──────────────────┐         ┌─────────────┐ │
│  │  CLIENT BROWSER  │         │  FASTAPI SERVER   │         │  PRESALES   │ │
│  │  /p/{slug}       │         │                  │         │  BROWSER    │ │
│  │                  │         │                  │         │  /analytics │ │
│  │  Toggle event ───┼── WS ──→│  Toggle Handler   │── WS ──→│             │ │
│  │                  │         │  ┌──────────────┐│         │  Toggle     │ │
│  │  Updated cost  ←─┼── WS ──┤  │ Dependency   ││         │  history    │ │
│  │  Updated time  ←─┼── WS ──┤  │ Engine       ││         │  updates    │ │
│  │  Updated proto ←─┼── WS ──┤  │              ││         │             │ │
│  │                  │         │  │ Recalculates:││         │  AI insight │ │
│  │  Discussion    ──┼── WS ──→│  │ • Cost       ││         │  updates    │ │
│  │  AI response   ←─┼── WS ──┤  │ • Timeline   ││         │             │ │
│  │                  │         │  │ • Team size  ││         │             │ │
│  │                  │         │  │ • Proto cfg  ││         │             │ │
│  │  Analytics     ──┼── WS ──→│  └──────────────┘│── WS ──→│  Analytics  │ │
│  │  beacon          │         │                  │         │  event log  │ │
│  │  (time on section│         │  Analytics       │         │             │ │
│  │   scroll depth)  │         │  Event Store     │         │             │ │
│  │                  │         │                  │         │             │ │
│  └─────────────────┘         └──────────────────┘         └─────────────┘ │
│                                                                             │
│  WebSocket Rooms:                                                           │
│  • /ws/proposal/{slug}/client   — Client connection                         │
│  • /ws/proposal/{slug}/team     — Presales team connection                  │
│  • Events are broadcast to appropriate rooms                                │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### API Endpoints (Phase 4):
```
# Client-facing (public, no auth)
GET   /api/p/{slug}                    Get Living Proposal data
POST  /api/p/{slug}/toggle             Toggle feature ON/OFF
GET   /api/p/{slug}/calculate          Recalculate cost/timeline
POST  /api/p/{slug}/discuss            Client asks AI a question
GET   /api/p/{slug}/prototype          Get current prototype config

# Presales-facing (private)
GET   /api/proposals/{id}/analytics    Engagement analytics
GET   /api/proposals/{id}/toggles      Toggle event history  
GET   /api/proposals/{id}/insights     AI-generated insights
GET   /api/proposals/{id}/export/pdf   Export current config as PDF

# WebSocket
WS    /ws/proposal/{slug}/client       Client real-time channel
WS    /ws/proposal/{slug}/team         Presales team channel
```

---

## FULL TECH STACK

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  TECH STACK                                                                  │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  FRONTEND                                                           │   │
│  │                                                                     │   │
│  │  Framework:     Next.js 16 (App Router)                             │   │
│  │  Styling:       TailwindCSS + ShadcnUI                              │   │
│  │  Animations:    Motion (motion/react)                                       │   │
│  │  Charts:        Recharts (phase breakdown, confidence radar)        │   │
│  │  Icons:         Lucide React                                        │   │
│  │  Real-time:     Native WebSocket client                             │   │
│  │  SSE:           EventSource API (for War Room stream)               │   │
│  │                                                                     │   │
│  │  Route Structure:                                                   │   │
│  │  /(creator)/upload              — RFP upload                        │   │
│  │  /(creator)/war-room/[id]       — Agent debate view                 │   │
│  │  /(creator)/strategies/[id]     — Triple strategy comparison        │   │
│  │  /(creator)/proposals/[id]/edit — Customize before sharing          │   │
│  │  /(creator)/proposals/[id]/analytics — Engagement dashboard         │   │
│  │  /(client)/p/[slug]            — Living Proposal (public)           │   │
│  │  /(client)/p/[slug]/prototype  — Full-screen prototype view         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  BACKEND                                                            │   │
│  │                                                                     │   │
│  │  Framework:     Python FastAPI (async)                              │   │
│  │  Agents:        LangGraph (state machine orchestration)             │   │
│  │  LLM:           GPT-4o via OpenRouter (analysis, debate, impact)    │   │
│  │  LLM (fast):    GPT-4o-mini via OpenRouter (discussion AI, <2s)    │   │
│  │  Streaming:     sse-starlette (agent debate), websockets (toggles)  │   │
│  │  Database:      SQLite + SQLAlchemy (proposals, analytics, discuss) │   │
│  │  Doc Parsing:   PyMuPDF, python-docx, openpyxl, email.parser       │   │
│  │  PDF Export:    WeasyPrint                                          │   │
│  │  Validation:    Pydantic v2                                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  INFRASTRUCTURE                                                     │   │
│  │                                                                     │   │
│  │  Frontend:      Vercel (Next.js optimized)                          │   │
│  │  Backend:       Railway (FastAPI + WebSocket)                        │   │
│  │  Database:      SQLite file on Railway (sufficient for hackathon)   │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## DATABASE SCHEMA

```sql
-- Proposals
CREATE TABLE proposals (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    rfp_filename TEXT,
    rfp_text TEXT,
    client_name TEXT,
    client_intel JSON,          -- competitive intelligence brief
    status TEXT DEFAULT 'draft', -- draft, analyzing, ready, shared
    selected_strategy TEXT,      -- conservative, balanced, aggressive
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    shared_at TIMESTAMP
);

-- Agent Analysis State
CREATE TABLE analysis_state (
    id TEXT PRIMARY KEY,
    proposal_id TEXT REFERENCES proposals(id),
    requirements JSON,           -- extracted requirements
    tech_stack JSON,             -- recommended stack with reasoning
    modules JSON,                -- module/feature breakdown
    strategies JSON,             -- 3 strategy variants
    risks JSON,                  -- flagged risks
    assumptions JSON,            -- confirmed assumptions
    confidence_scores JSON,      -- per-category confidence
    prototype_config JSON,       -- screen templates + navigation
    feature_dependencies JSON,   -- dependency tree
    impact_notes JSON,           -- per-feature impact text
    agent_messages JSON          -- full debate log
);

-- Analytics Events
CREATE TABLE analytics_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    proposal_id TEXT REFERENCES proposals(id),
    event_type TEXT NOT NULL,    -- page_view, section_view, toggle, question, prototype_click
    event_data JSON,             -- {feature_id, from_state, to_state, duration_ms, etc.}
    client_ip TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Discussion Messages
CREATE TABLE discussions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    proposal_id TEXT REFERENCES proposals(id),
    sender TEXT NOT NULL,        -- client, ai
    message TEXT NOT NULL,
    ai_response TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## COMPLETE API REFERENCE

```yaml
# ─── PHASE 1: INTAKE ───
POST   /api/upload
  Body: multipart/form-data (file)
  Returns: {session_id, filename, status: "parsing"}

GET    /api/session/{id}/parse-status  (SSE)
  Stream: {pages_parsed, requirements_found, client_detected}

GET    /api/session/{id}/intel
  Returns: {client_name, funding, tech_stack_hints, industry, compliance_reqs}

# ─── PHASE 2: WAR ROOM ───
POST   /api/session/{id}/start-analysis
  Returns: {status: "started"}

GET    /api/session/{id}/stream  (SSE)
  Stream: agent_start, agent_stream, agent_flag, ask_back, 
          intervention_ack, agent_adapt, confidence_update, phase_complete

POST   /api/session/{id}/intervene
  Body: {type: "preset", value: "optimize_mvp"}
  Returns: {acknowledged: true}

POST   /api/session/{id}/ask-back
  Body: {question_id, selected_option}
  Returns: {acknowledged: true, assumption_confirmed}

# ─── PHASE 3: TRIPLE STRIKE ───
GET    /api/session/{id}/strategies
  Returns: {conservative: {...}, balanced: {...}, aggressive: {...}, 
            confidence_radar: {...}}

POST   /api/session/{id}/select-strategy
  Body: {strategy: "balanced"}
  Returns: {status: "generating_living_proposal"}

POST   /api/session/{id}/generate-living
  Returns: {slug, url, status: "ready"}

# ─── PHASE 4: LIVING PROPOSAL ───
GET    /api/p/{slug}
  Returns: {proposal_data, features, costs, timeline, prototype_config}

POST   /api/p/{slug}/toggle
  Body: {feature_id, enabled: true/false}
  Returns: {updated_cost, updated_timeline, updated_team, 
            updated_prototype, impact_note, dependency_changes}

POST   /api/p/{slug}/discuss
  Body: {message: "Can we use Adyen?"}
  Returns: {ai_response, response_time_ms}

GET    /api/p/{slug}/prototype
  Returns: {screens[], navigation, theme, active_features[]}

# ─── ANALYTICS ───
GET    /api/proposals/{id}/analytics
  Returns: {views, total_time, section_engagement[], toggle_history[]}

GET    /api/proposals/{id}/insights
  Returns: {ai_summary, key_observations[], recommendations[]}

GET    /api/proposals/{id}/export/pdf
  Returns: PDF file of client's current configuration

# ─── WEBSOCKET ───
WS     /ws/proposal/{slug}/client
  Events: toggle_ack, cost_update, prototype_update, discussion_response

WS     /ws/proposal/{slug}/team
  Events: client_viewing, toggle_event, question_asked, engagement_update
```

---

## FOLDER STRUCTURE

```
proposalforge/
├── web/                              # Next.js 16 Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── (creator)/            # Internal presales views
│   │   │   │   ├── upload/page.tsx
│   │   │   │   ├── war-room/[id]/page.tsx
│   │   │   │   ├── strategies/[id]/page.tsx
│   │   │   │   ├── proposals/[id]/
│   │   │   │   │   ├── edit/page.tsx
│   │   │   │   │   └── analytics/page.tsx
│   │   │   │   └── layout.tsx
│   │   │   ├── (client)/             # Public client views
│   │   │   │   ├── p/[slug]/
│   │   │   │   │   ├── page.tsx       # Living Proposal
│   │   │   │   │   └── prototype/page.tsx
│   │   │   │   └── layout.tsx
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx               # Landing
│   │   ├── components/
│   │   │   ├── upload/                # Upload zone, file preview
│   │   │   ├── war-room/             # Agent cards, debate stream, interventions
│   │   │   ├── strategies/           # Triple comparison, confidence radar
│   │   │   ├── living-proposal/      # Scope configurator, dashboard, impact notes
│   │   │   ├── prototype/            # Phone frame, renderer, templates
│   │   │   │   ├── PhoneFrame.tsx
│   │   │   │   ├── PrototypeRenderer.tsx
│   │   │   │   ├── BottomTabNav.tsx
│   │   │   │   └── templates/
│   │   │   │       ├── SplashScreen.tsx
│   │   │   │       ├── LoginScreen.tsx
│   │   │   │       ├── SignUpForm.tsx
│   │   │   │       ├── OnboardingSteps.tsx
│   │   │   │       ├── HomeDashboard.tsx
│   │   │   │       ├── SearchFilterList.tsx
│   │   │   │       ├── MapViewScreen.tsx
│   │   │   │       ├── DetailProfile.tsx
│   │   │   │       ├── BookingFlow.tsx
│   │   │   │       ├── PaymentScreen.tsx
│   │   │   │       ├── ChatThread.tsx
│   │   │   │       └── ProfileEdit.tsx
│   │   │   ├── analytics/            # Heatmap, toggle history, AI insights
│   │   │   ├── discussion/           # Chat thread UI
│   │   │   └── ui/                   # ShadcnUI components
│   │   ├── lib/
│   │   │   ├── ws.ts                  # WebSocket client
│   │   │   ├── sse.ts                 # SSE client for War Room
│   │   │   └── api.ts                 # REST API client
│   │   └── hooks/
│   │       ├── useWarRoom.ts          # War Room SSE hook
│   │       ├── useLiveProposal.ts     # WebSocket sync hook
│   │       └── usePrototype.ts        # Prototype state hook
│   ├── tailwind.config.ts
│   ├── next.config.js
│   └── package.json
│
├── api/                              # Python FastAPI Backend
│   ├── main.py                        # FastAPI app + CORS + routes
│   ├── config.py                      # OpenRouter keys, settings
│   ├── models/
│   │   ├── database.py                # SQLAlchemy + SQLite setup
│   │   ├── schemas.py                 # Pydantic models
│   │   └── state.py                   # LangGraph ProposalState
│   ├── services/
│   │   ├── parser.py                  # Document parsing pipeline
│   │   ├── intel.py                   # Competitive intelligence
│   │   ├── agents/
│   │   │   ├── analyst.py             # Agent 1: requirement extraction
│   │   │   ├── architect.py           # Agent 2: tech stack + modules
│   │   │   ├── estimator.py           # Agent 3: cost + strategies
│   │   │   └── orchestrator.py        # LangGraph state machine
│   │   ├── prototype_mapper.py        # Module → screen template mapping
│   │   ├── dependency_engine.py       # Feature dependency calculations
│   │   ├── impact_generator.py        # Impact note generation
│   │   ├── discussion_ai.py           # Client Q&A responder
│   │   ├── analytics_engine.py        # Engagement tracking + AI insights
│   │   └── pdf_export.py              # WeasyPrint PDF generation
│   ├── routes/
│   │   ├── upload.py                  # /api/upload
│   │   ├── session.py                 # /api/session/* (war room)
│   │   ├── strategies.py              # /api/session/*/strategies
│   │   ├── living_proposal.py         # /api/p/* (client-facing)
│   │   ├── analytics.py               # /api/proposals/*/analytics
│   │   └── websocket.py               # /ws/* handlers
│   ├── prompts/
│   │   ├── analyst.txt                # Agent 1 system prompt
│   │   ├── architect.txt              # Agent 2 system prompt
│   │   ├── estimator.txt              # Agent 3 system prompt
│   │   ├── prototype_mapper.txt       # Template mapping prompt
│   │   ├── impact_notes.txt           # Impact generation prompt
│   │   └── discussion.txt             # Client Q&A prompt
│   ├── knowledge/
│   │   ├── tech_stack.json            # Company's available tech
│   │   ├── pricing_rules.json         # Rate cards, overhead %
│   │   └── risk_patterns.json         # Common RFP traps
│   ├── requirements.txt
│   └── Dockerfile
│
├── data/                             # Sample data for demo
│   ├── sample_rfps/
│   │   ├── healthcare_platform.pdf
│   │   ├── ecommerce_app.pdf
│   │   └── saas_dashboard.pdf
│   └── demo_cache/                    # Pre-cached responses for demo mode
│       └── healthcare_platform.json
│
├── docs/
│   ├── pitch_deck.pptx
│   └── demo_script.md
│
└── README.md
```

---

## DEPLOYMENT

```
┌─────────────────────────────────────────────────────────────────┐
│  DEPLOYMENT ARCHITECTURE                                         │
│                                                                  │
│  ┌──────────────────────────┐    ┌────────────────────────────┐ │
│  │  VERCEL                   │    │  RAILWAY                    │ │
│  │                          │    │                            │ │
│  │  Next.js Frontend        │    │  FastAPI Backend            │ │
│  │  • SSR for client view   │───→│  • REST API                │ │
│  │  • Static for creator    │    │  • SSE streaming            │ │
│  │  • Edge functions        │    │  • WebSocket server          │ │
│  │  • Auto-scaling          │    │  • SQLite database           │ │
│  │                          │    │  • LLM orchestration         │ │
│  │  URL: proposalforge.     │    │                            │ │
│  │       vercel.app         │    │  URL: proposalforge-api.   │ │
│  │                          │    │       railway.app           │ │
│  └──────────────────────────┘    └────────────────────────────┘ │
│                                                                  │
│  Environment Variables:                                          │
│  • OPENROUTER_API_KEY                                            │
│  • NEXT_PUBLIC_API_URL                                           │
│  • NEXT_PUBLIC_WS_URL                                            │
│  • DATABASE_URL (SQLite path)                                    │
│  • DEMO_MODE=true (for cached responses during demo)             │
└─────────────────────────────────────────────────────────────────┘
```

---

## QUICK START COMMANDS

```bash
# Clone & setup
mkdir proposalforge && cd proposalforge
git init

# Frontend
npx create-next-app@latest web --yes
cd web
npx shadcn@latest init
npm install motion recharts lucide-react
cd ..

# Backend
mkdir -p api/{models,services/agents,routes,prompts,knowledge}
cd api
python -m venv venv && source venv/bin/activate
pip install fastapi uvicorn[standard] langgraph langchain-openai \
  sqlalchemy aiosqlite python-multipart pymupdf python-docx openpyxl \
  sse-starlette websockets httpx weasyprint pydantic
cd ..

# Sample data
mkdir -p data/{sample_rfps,demo_cache}
```