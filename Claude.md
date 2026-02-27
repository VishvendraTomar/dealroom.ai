
# CLAUDE.md — dealroom.ai Project Context

## PROJECT OVERVIEW

dealroom.ai is an AI-powered presales automation platform built for a 48-hour hackathon.
It transforms static RFP-to-proposal workflows into an interactive, intelligent experience.

### The Core Flow:
1. **INTAKE & INTELLIGENCE**: Upload RFP (PDF/DOCX/Excel/Email) → AI parses it AND researches the client (competitive intelligence)
2. **AGENT WAR ROOM**: 3 AI agents (Analyst, Architect, Estimator) analyze the RFP sequentially. Their reasoning is streamed live to the UI via SSE. User can intervene with preset strategy buttons.
3. **TRIPLE STRIKE**: System generates 3 proposal strategies (Conservative/Balanced/Aggressive) with confidence scores.
4. **LIVING PROPOSAL**: Instead of a static PDF, generates an interactive shareable link where the client can:
   - Toggle features ON/OFF and watch cost/timeline update in real-time
   - See a clickable prototype of their app (auto-generated from the RFP, rendered in a phone frame)
   - Read business impact notes per toggle ("Removing Map View increases search friction by 40%")
   - Ask AI questions via a discussion thread
   - The presales team sees real-time analytics on client engagement

### What Makes This Unique (Hackathon Differentiators):
- **Agent War Room**: Visible AI reasoning, not a black box
- **Living Proposal**: Interactive link, not a dead PDF
- **Auto-Generated Prototype**: Clickable app screens from an RFP — template composition, not code generation
- **Client Analytics**: "Client spent 6 min on Payments" — sales intelligence that doesn't exist anywhere
- **Triple Strategy**: Conservative/Balanced/Aggressive with confidence radar
- **Competitive Intelligence**: Web search + job post scanning for client context

## TECH STACK

> **IMPORTANT: Always use the latest stable version of every package.**
> Do NOT hardcode versions. Use `@latest` for pnpm/npx and no version pins for pip.
> If a package has been renamed or deprecated, use the current replacement.
> **Package manager: Use `pnpm` (not npm/yarn) for all frontend dependencies.**

### Frontend: Next.js 16 (App Router)
- TypeScript
- TailwindCSS + ShadcnUI for components
  - ShadcnUI init: `pnpm dlx shadcn@latest init` (NOT `shadcn-ui`, the package is now just `shadcn`)
  - Add components: `pnpm dlx shadcn@latest add [component]`
- `motion` for animations (the package formerly known as `framer-motion` has been renamed to `motion`)
  - Import: `import { motion } from "motion/react"`
- Recharts for charts (phase breakdown, confidence radar)
- Lucide React for icons
- Native EventSource for SSE (War Room stream)
- Native WebSocket for real-time sync (Living Proposal)

### Backend: Python FastAPI
- LangGraph for agent orchestration (state machine)
- OpenAI GPT-4o via OpenRouter for analysis (OPENROUTER_API_KEY)
- OpenAI GPT-4o-mini via OpenRouter for fast responses (discussion AI)
- sse-starlette for SSE streaming
- websockets for real-time client-presales sync
- SQLite + SQLAlchemy (async with aiosqlite) for persistence
- PyMuPDF for PDF parsing, python-docx for DOCX, openpyxl for Excel
- WeasyPrint for PDF export
- Pydantic v2 for validation

### Deployment
- Frontend: Vercel
- Backend: Railway
- Database: SQLite (file-based, sufficient for hackathon)

### Scaffold Commands (use these exact commands)
```bash
# Frontend
pnpm create next-app web --yes
cd web
pnpm dlx shadcn@latest init
pnpm add motion recharts lucide-react
cd ..

# Backend
pip install fastapi uvicorn[standard] langgraph langchain-openai \
  sqlalchemy aiosqlite python-multipart pymupdf python-docx openpyxl \
  sse-starlette websockets httpx weasyprint pydantic
```

## FOLDER STRUCTURE

```
dealroom/
├── web/                              # Next.js 16 Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── (creator)/            # Internal presales views
│   │   │   │   ├── upload/page.tsx
│   │   │   │   ├── war-room/[id]/page.tsx
│   │   │   │   ├── strategies/[id]/page.tsx
│   │   │   │   └── proposals/[id]/
│   │   │   │       ├── edit/page.tsx
│   │   │   │       └── analytics/page.tsx
│   │   │   ├── (client)/             # Public client views
│   │   │   │   └── p/[slug]/
│   │   │   │       ├── page.tsx       # Living Proposal
│   │   │   │       └── prototype/page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx               # Landing page
│   │   ├── components/
│   │   │   ├── upload/
│   │   │   ├── war-room/
│   │   │   ├── strategies/
│   │   │   ├── living-proposal/
│   │   │   ├── prototype/
│   │   │   │   ├── PhoneFrame.tsx
│   │   │   │   ├── PrototypeRenderer.tsx
│   │   │   │   ├── BottomTabNav.tsx
│   │   │   │   └── templates/        # 12 pre-built screen templates
│   │   │   ├── analytics/
│   │   │   ├── discussion/
│   │   │   └── ui/                   # ShadcnUI
│   │   ├── lib/
│   │   │   ├── ws.ts                  # WebSocket client helper
│   │   │   ├── sse.ts                 # SSE client helper
│   │   │   └── api.ts                 # REST API client
│   │   └── hooks/
│   │       ├── useWarRoom.ts
│   │       ├── useLiveProposal.ts
│   │       └── usePrototype.ts
│   └── package.json
│
├── api/                              # Python FastAPI Backend
│   ├── main.py
│   ├── config.py
│   ├── models/
│   │   ├── database.py
│   │   ├── schemas.py
│   │   └── state.py                   # LangGraph ProposalState
│   ├── services/
│   │   ├── parser.py                  # Document parsing
│   │   ├── intel.py                   # Competitive intelligence
│   │   ├── agents/
│   │   │   ├── analyst.py
│   │   │   ├── architect.py
│   │   │   ├── estimator.py
│   │   │   └── orchestrator.py        # LangGraph state machine
│   │   ├── prototype_mapper.py
│   │   ├── dependency_engine.py
│   │   ├── impact_generator.py
│   │   ├── discussion_ai.py
│   │   ├── analytics_engine.py
│   │   └── pdf_export.py
│   ├── routes/
│   │   ├── upload.py
│   │   ├── session.py
│   │   ├── strategies.py
│   │   ├── living_proposal.py
│   │   ├── analytics.py
│   │   └── websocket.py
│   ├── prompts/                       # Agent system prompts (txt files)
│   └── knowledge/                     # Company tech stack, pricing rules
│
└── data/                             # Sample RFPs for demo
    ├── sample_rfps/
    └── demo_cache/                    # Pre-cached responses for demo mode
```

## API ENDPOINTS

```
# Phase 1: Intake
POST   /api/upload                       Upload RFP
GET    /api/session/{id}/parse-status    SSE: parsing progress
GET    /api/session/{id}/intel           Client intelligence brief

# Phase 2: War Room
POST   /api/session/{id}/start-analysis  Start agents
GET    /api/session/{id}/stream          SSE: agent debate stream
POST   /api/session/{id}/intervene       User preset intervention
POST   /api/session/{id}/ask-back        User answers ambiguity

# Phase 3: Strategies
GET    /api/session/{id}/strategies      3 strategies + confidence
POST   /api/session/{id}/select-strategy Select one
POST   /api/session/{id}/generate-living Generate Living Proposal

# Phase 4: Living Proposal (public, no auth)
GET    /api/p/{slug}                     Full proposal data
POST   /api/p/{slug}/toggle              Toggle feature
POST   /api/p/{slug}/discuss             Client asks AI question
GET    /api/p/{slug}/prototype           Prototype config

# Analytics (private)
GET    /api/proposals/{id}/analytics     Engagement data
GET    /api/proposals/{id}/insights      AI-generated insights
GET    /api/proposals/{id}/export/pdf    Export PDF

# WebSocket
WS     /ws/proposal/{slug}/client        Client channel
WS     /ws/proposal/{slug}/team          Presales team channel
```

## SSE EVENT FORMAT (War Room)

```jsonc
{"event": "agent_start", "agent": "analyst", "status": "Analyzing requirements..."}
{"event": "agent_stream", "agent": "analyst", "chunk": "Found 28 requirements across 6 modules."}
{"event": "agent_flag", "agent": "analyst", "type": "risk", "severity": "high", "message": "GDPR on pg 31 but no data residency", "page_ref": 31}
{"event": "ask_back", "agent": "analyst", "question": "Authentication type?", "options": ["OAuth2 + OTP", "SAML/SSO", "Email+Password"]}
{"event": "intervention", "type": "preset", "value": "optimize_mvp"}
{"event": "agent_adapt", "agent": "estimator", "message": "Moved 4 features to Phase 2. Saving $36K."}
{"event": "confidence_update", "scores": {"requirements": 0.92, "tech_stack": 0.78, "estimates": 0.65}}
{"event": "phase_complete", "phase": "war_room"}
```

## PROTOTYPE SYSTEM

The prototype uses TEMPLATE COMPOSITION, not code generation.
- 12 pre-built React+TailwindCSS screen templates
- AI maps RFP modules → template IDs + props
- PrototypeRenderer takes a config JSON and renders screens in a PhoneFrame
- When client toggles a feature OFF, the corresponding screen disappears
- Templates: SplashScreen, LoginScreen, SignUpForm, OnboardingSteps, HomeDashboard, SearchFilterList, MapViewScreen, DetailProfile, BookingFlow, PaymentScreen, ChatThread, ProfileEdit

Each template:
- Accepts props: {title, fields[], theme, items[], etc.}
- Uses ShadcnUI + TailwindCSS + Lucide icons
- Populated with realistic placeholder data (not lorem ipsum)
- Mobile-first (375px width)

## KEY DESIGN DECISIONS

1. **Dark theme for War Room** (creator views) — feels like mission control
2. **Light theme for Living Proposal** (client views) — clean, professional
3. **Phone frame CSS wrapper** for prototype — not a native app, just web in a device frame
4. **Preset intervention buttons** (not free-text) — more reliable for demo
5. **3 sequential agents** (not parallel debate) — simpler to implement, streamed as visible reasoning
6. **SQLite** not PostgreSQL — zero setup for hackathon
7. **Demo mode** — pre-cached AI responses for the main demo RFP to ensure speed and reliability

## IMPORTANT CONVENTIONS

- Use `src/` directory in Next.js
- Use App Router (not Pages Router)
- Route groups: `(creator)` for internal, `(client)` for public
- All API calls go through `src/lib/api.ts`
- WebSocket through `src/lib/ws.ts`
- SSE through `src/lib/sse.ts`
- Backend uses async FastAPI throughout
- Pydantic v2 for all request/response models
- Environment variables: OPENROUTER_API_KEY, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_WS_URL, DEMO_MODE
```

---

## PART 2: STEP-BY-STEP EXECUTION GUIDE

### Team: 4 people, 2 days (~20 hours each)
- **YOU (Tech Lead)**: Frontend — Next.js, all UI components, prototype templates
- **AI ENGINEER**: Backend agents — LangGraph, prompts, LLM integration
- **FULL STACK**: Backend infra — API routes, WebSocket, DB, deployment
- **BA**: Sample data, agent prompt co-design, impact notes, demo script

---

## 🟢 PRE-HACKATHON CHECKLIST (Do Tonight)

```
□ Create GitHub repo: dealroom-ai
□ Everyone clones it
□ Confirm OpenRouter API key works (test with curl)
□ Check if estimation tool has an API (determines bridge feature)
□ BA: Start drafting 2-3 sample RFPs (anonymized real patterns)
□ Everyone: Ensure dev environment ready
   - Node.js 18+ installed
   - Python 3.11+ installed
   - VS Code / preferred editor ready
```

---

## DAY 1: FOUNDATION SPRINT

### Hour 0-1: Project Setup (ALL HANDS)

**YOU (Frontend):**
```
Prompt to Claude Code:
"Set up the Next.js 16 frontend project in /web with TypeScript, TailwindCSS,
App Router, and src directory. Initialize ShadcnUI using `pnpm dlx shadcn@latest init`.
Install motion (the animation library, `pnpm add motion`),
recharts, and lucide-react. Create the route group structure:
(creator) routes for upload, war-room/[id], strategies/[id], proposals/[id]/edit,
proposals/[id]/analytics. (client) routes for p/[slug] and p/[slug]/prototype.
Create placeholder pages for each route. Create lib/api.ts, lib/ws.ts, lib/sse.ts
helper files with basic structure. Set up environment variables for NEXT_PUBLIC_API_URL
and NEXT_PUBLIC_WS_URL."
```

**AI ENGINEER + FULL STACK (Backend):**
```
Prompt to Claude Code:
"Set up a Python FastAPI backend in /api. Create the folder structure: models/,
services/agents/, routes/, prompts/, knowledge/. Set up SQLite with SQLAlchemy
(async). Create database models: proposals (id, slug, rfp_text, client_intel,
status, selected_strategy, created_at), analysis_state (requirements, tech_stack,
modules, strategies, risks, confidence_scores, prototype_config as JSON fields),
analytics_events (event_type, event_data JSON, created_at), discussions
(sender, message, ai_response). Set up CORS for localhost:3000. Create config.py
for OpenRouter API key. Create basic health check endpoint. Install:
fastapi, uvicorn, langgraph, langchain-openai, sqlalchemy, aiosqlite,
python-multipart, pymupdf, python-docx, openpyxl, sse-starlette, websockets,
httpx, weasyprint, pydantic. Use latest stable versions for everything —
do NOT pin versions in requirements.txt."
```

**BA:**
- Start creating sample RFP #1 (main demo RFP — health/wellness platform, ~6-8 modules)
- Use the JFIT sheet structure as reference for realistic module breakdown

### Hour 1-3: Upload + Document Parsing

**YOU (Frontend):**
```
"Build the upload page at /(creator)/upload/page.tsx. Create a drag-and-drop
upload zone component that accepts PDF, DOCX, XLSX, and email files. Show file
preview after selection. Add a 'Start Analysis' button. After upload, show a
streaming progress view that connects to SSE endpoint /api/session/{id}/parse-status
and shows: pages parsed, requirements found, client detected. Use Motion (motion/react)
for smooth progress animations. Dark theme — think mission control aesthetic.
Use ShadcnUI Card, Button, and Progress components."
```

**AI ENGINEER:**
```
"Build the document parsing service at api/services/parser.py. Create functions:
parse_pdf (using PyMuPDF — extract text per page with page numbers),
parse_docx (using python-docx), parse_excel (using openpyxl — extract all
cell data as structured text), parse_email (using email.parser). Each returns:
{pages: [{page_num, text}], raw_text, sections_detected}. Create a normalizer
that classifies sections (requirements, legal, budget, timeline, etc.) using
a simple LLM call to GPT-4o-mini. Output: enriched input JSON."
```

**FULL STACK:**
```
"Build the upload API route at api/routes/upload.py. POST /api/upload accepts
multipart file upload, saves to temp storage, creates a proposal record in SQLite,
triggers parsing in background. GET /api/session/{id}/parse-status returns SSE
stream of parsing progress. Build the SSE streaming infrastructure using
sse-starlette. Return events: {pages_parsed, requirements_found, status}."
```

### Hour 3-6: War Room (Core Feature)

**YOU (Frontend):**
```
"Build the War Room page at /(creator)/war-room/[id]/page.tsx. Layout:
- Top: 3 agent cards in a row (Analyst 🔬, Architect 🏗️, Estimator 💰).
  Each card shows: agent name, avatar icon, current status (idle/thinking/speaking/done).
  Active agent has a pulsing glow animation (Motion (motion/react)).
- Middle: Debate stream — chat-like interface showing agent messages as they stream
  in via SSE. Each message has the agent's color and icon. Risk flags from Sentinel
  show as red-bordered alert cards. Ask-back questions show as interactive cards
  with clickable option buttons.
- Bottom: Preset intervention buttons row: [🎯 Optimize MVP] [💰 Reduce Cost]
  [📱 Mobile-First] [⚡ Prioritize Speed]. Clicking sends POST to /api/session/{id}/intervene.
- Right sidebar: Running confidence scores that update as agents work.

Connect to SSE endpoint /api/session/{id}/stream. Handle all event types:
agent_start, agent_stream, agent_flag, ask_back, intervention, agent_adapt,
confidence_update, phase_complete. Dark theme. Motion (motion/react) for message
entrance animations."
```

**AI ENGINEER:**
```
"Build the 3-agent system using LangGraph.

1. Create the ProposalState TypedDict at api/models/state.py with fields:
rfp_text, rfp_pages, client_intel, requirements, compliance_needs, ambiguities,
contradictions, budget_signals, timeline_signals, user_interventions,
confirmed_assumptions, tech_stack, modules, architecture_notes, prototype_mapping,
strategies (dict with conservative/balanced/aggressive), feature_estimates,
cost_breakdown, confidence_scores, risks, feature_dependencies, impact_notes,
prototype_config, current_phase, agent_messages.

2. Create Agent 1 (Analyst) at api/services/agents/analyst.py:
System prompt: You are The Analyst. Extract functional and non-functional requirements
from the RFP. Identify compliance needs (HIPAA, GDPR, SOC2). Flag ambiguities,
contradictions, and unrealistic expectations. Detect budget and timeline signals.
Cite specific page numbers. Output structured JSON.

3. Create Agent 2 (Architect) at api/services/agents/architect.py:
System prompt: You are The Architect. Given requirements and client intel, decide
tech stack with reasoning, design module breakdown (Module → Features → Sub-features),
map each module to a screen template from the available list: [splash_screen,
login_screen, signup_form, onboarding_steps, home_dashboard, search_filter_list,
map_view, detail_profile, booking_flow, payment_screen, chat_thread, profile_edit].
Use the company's available tech: React, React Native, Node.js, Python, PostgreSQL, AWS.

4. Create Agent 3 (Estimator) at api/services/agents/estimator.py:
System prompt: You are The Estimator. Calculate development hours per module.
Assign MoSCoW priority (Must/Should/Could/Won't Have). Generate 3 strategies:
Conservative (proven stack, extra buffers, Must Have only),
Balanced (optimal cost-risk, Must+Should, phased delivery),
Aggressive (lean team, all features, higher risk).
Apply confidence scores per estimate. Use pricing rules: FE $80/hr, BE $90/hr,
QA 20% overhead, PM 15% overhead, 10% buffer.

5. Create the orchestrator at api/services/agents/orchestrator.py:
LangGraph graph: ANALYZE → (ASK_BACK if needed) → ARCHITECT → ESTIMATE → COMPLETE.
Each node calls the respective agent, streams messages via a callback, and updates state.
Handle user interventions by injecting constraints into the current agent's context."
```

**FULL STACK:**
```
"Build the War Room API routes at api/routes/session.py.
POST /api/session/{id}/start-analysis — triggers the LangGraph orchestrator.
GET /api/session/{id}/stream — SSE endpoint that yields agent debate events as
they're produced by the orchestrator. Each event is JSON with: event type, agent name,
message content, confidence scores, etc.
POST /api/session/{id}/intervene — receives {type: 'preset', value: 'optimize_mvp'}
and injects it into the LangGraph state.
POST /api/session/{id}/ask-back — receives user's answer to an ambiguity question.
Ensure SSE connection stays alive and streams in real-time."
```

**BA:**
- Finish sample RFP #1 (health/wellness platform)
- Start co-designing agent prompts with AI engineer
- Define what makes a realistic analyst output, architect decision, estimator calculation
- List 10+ common RFP traps for Sentinel-like risk detection

### Hour 6-8: War Room Integration + Testing

**YOU (Frontend):**
```
"Connect the War Room frontend to the real SSE backend. Test the full flow:
upload RFP → start analysis → watch agents stream messages. Fix any SSE
connection issues. Add smooth scrolling to the debate stream (auto-scroll
to latest message). Add a 'thinking' animation on the active agent card.
When phase_complete event fires, show a 'View Strategies' button that
navigates to /strategies/[id]."
```

**AI ENGINEER:**
- Test all 3 agents end-to-end with sample RFP #1
- Refine prompts based on output quality (work with BA)
- Ensure streaming works (each agent yields messages as it processes)

**FULL STACK:**
- Test SSE streaming end-to-end
- Fix any CORS, connection timeout, or buffering issues
- Ensure intervention injection works

### Hour 8-10: Strategies View + Start Living Proposal Backend

**YOU (Frontend):**
```
"Build the Strategies page at /(creator)/strategies/[id]/page.tsx.
Show 3 strategy cards side by side: Conservative (🛡️ blue), Balanced (⚖️ green,
highlighted as recommended), Aggressive (🚀 red). Each shows: total cost,
timeline in weeks, team size, key bullet points.
Below: Confidence Radar — horizontal bar chart showing confidence % for:
Requirements, Tech Stack, Estimates, Timeline, Overall. Color: green >80%,
yellow 50-80%, red <50%. Use Recharts.
Bottom: [Select & Generate Living Proposal] button → POST to /api/session/{id}/select-strategy
then /api/session/{id}/generate-living → navigate to edit page.
Motion (motion/react) entrance animation for the cards (staggered slide-in)."
```

**AI ENGINEER:**
```
"Build the prototype mapper at api/services/prototype_mapper.py.
Takes the module breakdown from Agent 2 and maps each module to screen templates.
The LLM prompt should know the 12 available templates and their props.
Output: prototype config JSON with screens[], navigation (bottom_tabs), theme
(primary_color, accent_color based on client's domain).
Each screen: {id, template, props: {title, fields, items, etc.}, navigates_to}.
Also build api/services/impact_generator.py — for each toggleable feature,
generate impact_if_removed and impact_if_added in business language."
```

**FULL STACK:**
```
"Build the strategies and living proposal generation routes.
GET /api/session/{id}/strategies — returns the 3 strategies + confidence from analysis state.
POST /api/session/{id}/select-strategy — saves selected strategy.
POST /api/session/{id}/generate-living — takes selected strategy, generates:
  - Feature dependency tree (which features are locked, toggleable, dependencies)
  - Calls impact_generator for each toggleable feature
  - Calls prototype_mapper for screen config
  - Generates a unique slug
  - Saves everything to DB
  - Returns {slug, url}."
```

**BA:**
- Test War Room outputs with sample RFP — are modules realistic? Costs reasonable?
- Write impact notes for the main demo RFP features (business language, specific numbers)
- Start on sample RFP #2 (simpler, for backup demo)

### 🔴 DAY 1 END CHECKPOINT
```
□ Upload → Parse → War Room streams agents → Strategies display: WORKING
□ At least Analyst + Architect agents producing reasonable output
□ BA has validated agent outputs feel realistic
□ Living Proposal generation endpoint creates feature tree + prototype config
□ Everyone pushes to main branch
```

---

## DAY 2: LIVING PROPOSAL + PROTOTYPE + POLISH

### Hour 10-13: Living Proposal Frontend + Prototype Templates

**YOU (Frontend) — MOST CRITICAL DAY 2 WORK:**
```
"Build the Living Proposal client page at /(client)/p/[slug]/page.tsx.
This is the page the CLIENT sees via a shared link. Light theme, clean, professional.

Layout: Two-column on desktop, stacked on mobile.
LEFT COLUMN — Scope Configurator:
- Collapsible module sections (Accordion from ShadcnUI)
- Each module has a name, icon, total cost, and master toggle
- Inside each module: feature list with individual toggles (Switch from ShadcnUI)
- 🔒 icon for locked features (non-toggleable)
- When toggling, show an animated Impact Note card that slides in from the right
  (Motion (motion/react) AnimatePresence) with the business impact text
- Cost per feature shown in muted text

RIGHT COLUMN — Split into two sections:
TOP: Live Dashboard
- Large animated cost counter (use Motion (motion/react)'s useMotionValue and animate
  for smooth number transitions)
- Timeline in weeks (also animated)
- Team size
- Phase breakdown bar chart (Recharts BarChart, Phase 1 vs Phase 2)

BOTTOM: Live Prototype (Phone Frame)
- PhoneFrame component: CSS wrapper that looks like an iPhone
  (rounded corners, notch, 375x812px, dark border, shadow)
- Inside: PrototypeRenderer that reads the prototype config and renders
  the current screen template
- Bottom tab navigation
- Clicking elements navigates between screens
- When a feature is toggled OFF, its corresponding screen disappears from navigation

BELOW BOTH COLUMNS: Discussion Thread
- Simple chat interface: client types a message, AI responds
- Messages persist in a scrollable thread

Connect to WebSocket /ws/proposal/{slug}/client for real-time updates.
On toggle: POST /api/p/{slug}/toggle → receive updated costs/timeline/prototype →
update all dashboard numbers with smooth animation."
```

```
"Build the 12 prototype screen templates in components/prototype/templates/.
Each is a React component accepting props and using TailwindCSS + ShadcnUI.
They should look like real mobile app screens — polished, not placeholder-y.
Use Lucide icons. Populate with realistic dummy data.

1. SplashScreen — app name, tagline, icon, 'Get Started' button
2. LoginScreen — phone/OTP field, social login buttons (Google, Apple), 'Sign Up' link
3. SignUpForm — name, email, phone fields, social signup, terms checkbox
4. OnboardingSteps — step indicator, title, description, icon, next/skip buttons
5. HomeDashboard — greeting, stat cards row, upcoming items list, quick action buttons
6. SearchFilterList — search bar, filter chips, sortable list of cards with image/title/rating
7. MapViewScreen — placeholder map area, search bar, bottom sheet with nearby items
8. DetailProfile — cover image, avatar, name, rating, tabs (About/Services/Reviews), action button
9. BookingFlow — step indicator, date picker area, time slots grid, package selection, confirm button
10. PaymentScreen — order summary, payment method selector (card icons), promo code, pay button
11. ChatThread — message bubbles (sent/received), input bar, online indicator
12. ProfileEdit — avatar upload area, form fields, save button

All templates accept a 'theme' prop with primaryColor and accentColor.
All use max-width 375px styling (mobile-first)."
```

**AI ENGINEER:**
```
"Build the discussion AI responder at api/services/discussion_ai.py.
When a client asks a question via the discussion thread, the AI responds
in context of the full proposal (tech stack, modules, costs, timeline).
Use GPT-4o-mini for speed (<2 second responses). The system prompt should
include the full proposal context so answers are specific and informed.
Example: Client asks 'Can we use Adyen instead of Stripe?' → AI responds
with impact on cost, timeline, and technical considerations.

Also build the dependency engine at api/services/dependency_engine.py.
When a feature is toggled:
1. Check dependencies (can't enable child without parent)
2. Cascade disables (disable parent → disable all children)
3. Recalculate total cost, timeline, team size
4. Update prototype config (add/remove screens)
5. Return: {updated_cost, updated_timeline, updated_team, updated_prototype,
   impact_note, dependency_changes[]}"
```

**FULL STACK:**
```
"Build the Living Proposal API routes and WebSocket hub.

Routes at api/routes/living_proposal.py:
GET /api/p/{slug} — returns full proposal data (features, costs, prototype config)
POST /api/p/{slug}/toggle — {feature_id, enabled} → calls dependency engine →
  returns updated state → broadcasts via WebSocket
POST /api/p/{slug}/discuss — {message} → calls discussion AI → returns response
  → stores in discussions table
GET /api/p/{slug}/prototype — returns current prototype config

WebSocket at api/routes/websocket.py:
/ws/proposal/{slug}/client — client connects, receives: cost_update,
  prototype_update, discussion_response
/ws/proposal/{slug}/team — presales team connects, receives: client_viewing,
  toggle_event, question_asked

Also build analytics event tracking: on every client page view, section hover,
toggle, and discussion, log an analytics_event to the database."
```

**BA:**
- Full flow testing: upload sample RFP → war room → strategies → generate living proposal
- Validate: modules make sense, costs are realistic, impact notes are useful
- Fix prompts with AI engineer

### Hour 13-16: Analytics Dashboard + Polish

**YOU (Frontend):**
```
"Build the Analytics page at /(creator)/proposals/[id]/analytics/page.tsx.
Dark theme (matches War Room). This is the presales team's private view.

Top: Stats row — 👁️ Total views, ⏱️ Total time spent, 🕐 Last viewed

Middle Left: Engagement Heatmap — table/list showing each module with:
  section name, view count, time spent, toggle count. Most engaged section
  has a 🔥 emoji. Use color intensity to show engagement level.

Middle Right: Toggle History — chronological feed of toggle events.
  Each entry: timestamp, ON/OFF icon, feature name, cost impact (+/- $X).

Bottom: AI Insight Card — large card with the AI-generated summary.
  Example: 'Client is cost-conscious, focused on Payments section (6:30 spent).
  They removed AI features and BNPL. Asked about Adyen — they likely have
  an existing payment provider. Recommendation: prepare payment migration
  options for the call.'

Connect to WebSocket /ws/proposal/{slug}/team for live updates."
```

```
"Now polish everything:
1. War Room: ensure dark theme is consistent, add subtle grid background,
   agent cards have hover effects and state transitions
2. Living Proposal: ensure light theme is clean, add subtle shadow on phone frame,
   smooth toggle animations, cost counter counts up/down smoothly
3. Strategies page: add entrance animations (staggered card reveals)
4. Upload page: add file type icons, drag-over highlight state
5. Add a simple landing page at / with: headline, subheadline, 'Get Started' button
6. Ensure responsive layouts (at minimum: desktop works perfectly for demo)
7. Add loading skeletons for any async data
8. Add error states with friendly messages"
```

**AI ENGINEER:**
```
"Build the analytics insight generator at api/services/analytics_engine.py.
Takes the analytics events for a proposal (toggle history, time per section,
questions asked) and generates an AI insight summary using GPT-4o-mini.
The insight should: identify client's top concern (most time spent),
note their toggling pattern (cost-conscious? feature-hungry?), flag any
questions they asked, and provide a specific recommendation for the
presales team's next conversation.

Also create a demo_mode: when DEMO_MODE=true in env, the system uses
pre-cached AI responses for the main demo RFP instead of calling OpenRouter.
This ensures the demo is fast and reliable. Cache the full agent analysis
output, strategies, impact notes, and prototype config as a JSON file
in data/demo_cache/."
```

**FULL STACK:**
```
"Build analytics API routes at api/routes/analytics.py.
GET /api/proposals/{id}/analytics — returns aggregated engagement data:
  {views, total_time_seconds, section_engagement[], toggle_history[]}
GET /api/proposals/{id}/insights — calls analytics engine for AI summary
GET /api/proposals/{id}/export/pdf — generates PDF of client's current
  configuration using WeasyPrint

Then: Deploy to Vercel (frontend) and Railway (backend).
Set up environment variables on both platforms.
Test the full flow on deployed URLs.
Fix any CORS, WebSocket upgrade, or SSE buffering issues in production."
```

**BA:**
- Run the full demo flow 3+ times on deployed URL
- Create pitch deck (7-10 slides: Problem → Solution → Demo Flow → Architecture → Impact → Future Vision → Team)
- Write the demo script with exact timing (5 minutes total)
- Identify any bad AI outputs and fix prompts

### Hour 16-18: Integration Testing + Demo Prep

**ALL HANDS:**
```
□ Full flow test: Upload → War Room → Strategies → Living Proposal → Prototype → Analytics
□ Test with all sample RFPs (at least 2)
□ Test the "2 browser" demo: creator view + client view simultaneously
□ Verify WebSocket sync: client toggles → presales sees it live
□ Verify prototype updates when features are toggled
□ Test discussion AI: ask 3-4 different questions
□ Verify analytics: time tracking, toggle history, AI insights
□ Test on the projector/screen you'll use for demo (font sizes, colors)
□ Record backup demo video
```

### Hour 18-20: Final Polish + Rehearsal

**YOU:** Final UI tweaks, fix any visual bugs found during testing
**AI ENGINEER:** Speed optimization, ensure demo mode works perfectly
**FULL STACK:** Ensure deployment is stable, fix any production issues
**BA:** 3 full demo rehearsals with the team, time each section

### 🔴 DAY 2 END CHECKPOINT
```
□ Full flow works end-to-end on deployed URLs
□ Living Proposal with toggles, cost updates, and prototype: WORKING
□ Client analytics showing real engagement data: WORKING
□ Discussion AI responding to questions: WORKING
□ Demo rehearsed 3+ times, timed to exactly 5 minutes
□ Backup video recorded
□ Pitch deck ready
□ Team knows their speaking parts
```

---

## PART 3: KEY PROMPTS FOR CLAUDE CODE DURING BUILD

### When you're stuck on a specific component, use these:

**For any ShadcnUI component:**
"Add the [component_name] component from ShadcnUI to the project using pnpm dlx shadcn@latest add [component_name]"

**For fixing SSE issues:**
"The SSE connection to /api/session/{id}/stream is dropping/not streaming. Fix the EventSource connection in the useWarRoom hook. Ensure the FastAPI endpoint uses sse-starlette correctly with async generators. Check CORS headers include the SSE content type."

**For fixing WebSocket issues:**
"The WebSocket connection to /ws/proposal/{slug}/client is not connecting. Check: 1) FastAPI WebSocket route accepts upgrade, 2) CORS allows WS, 3) Frontend uses the correct WS URL (ws:// not http://), 4) Railway supports WebSocket (may need specific config)."

**For the prototype not updating on toggle:**
"When I toggle a feature in the Living Proposal, the prototype doesn't update. Fix the flow: toggle event → POST to /api/p/{slug}/toggle → dependency engine recalculates → returns updated prototype_config → WebSocket broadcasts → PrototypeRenderer re-renders with new config."

**For demo mode:**
"Create a demo mode that pre-caches all AI responses. When DEMO_MODE=true, instead of calling OpenRouter, load responses from data/demo_cache/healthcare_platform.json. This should work for: agent analysis, strategies, impact notes, prototype config, and discussion AI responses."

---

## PART 4: EMERGENCY FALLBACKS

If you're running behind schedule:

### CUT LIST (in order of what to sacrifice):
1. **Analytics AI insight** → just show raw toggle history, skip AI summary
2. **Competitive intelligence** → skip web search, hard-code client context
3. **Discussion thread** → remove client Q&A entirely
4. **Prototype toggle sync** → show static prototype, don't update on toggle
5. **3 strategies** → just generate 1 "Balanced" strategy
6. **Agent streaming** → show agents as loading steps, not streamed debate

### NEVER CUT:
- The Living Proposal with toggles + cost updates (THIS is the demo)
- The clickable prototype in phone frame (THIS is the wow moment)
- The War Room with visible agent reasoning (THIS shows technical depth)