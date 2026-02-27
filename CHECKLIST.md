# dealroom.ai — Project Checklist

## 0. Project Setup
- [x] GitHub repo created
- [x] Next.js 16 frontend scaffolded (pnpm, TypeScript, TailwindCSS, App Router, src/)
- [x] ShadcnUI initialized + motion, recharts, lucide-react installed
- [x] All route groups and placeholder pages created
- [x] lib/api.ts, lib/ws.ts, lib/sse.ts helpers created
- [x] Hook stubs: useWarRoom, useLiveProposal, usePrototype
- [x] FastAPI backend scaffolded with full folder structure
- [x] SQLite + async SQLAlchemy database models
- [x] All route files stubbed with APIRouter
- [x] CORS configured for localhost:3000
- [x] Health check endpoint working
- [x] requirements.txt + venv setup
- [x] data/sample_rfps/ and data/demo_cache/ directories
- [x] .env.local with NEXT_PUBLIC_API_URL and NEXT_PUBLIC_WS_URL

## 1. Upload & Document Parsing (Phase 1: Intake)
- [x] POST /api/upload — multipart file upload, saves to api/uploads/
- [x] Proposal record created in SQLite with status "parsing"
- [x] GET /api/session/{id}/parse-status — SSE streaming progress
- [x] Parser: PDF (PyMuPDF) — extract text per page
- [x] Parser: DOCX (python-docx) — extract text
- [x] Parser: Excel (openpyxl) — extract sheet data
- [x] Frontend: drag-and-drop upload zone (PDF, DOCX, XLSX)
- [x] Frontend: file icon by type, name, size display
- [x] Frontend: SSE connection for real-time parse progress
- [x] Frontend: progress bar with page count
- [x] Frontend: "Enter War Room" button → navigates to /war-room/{session_id}
- [x] Frontend: error handling + retry
- [x] Frontend: dark theme, motion animations
- [x] End-to-end tested: upload PDF → parse → progress stream → done

## 2. War Room (Phase 2: Agent Analysis)
### Backend — AI Agents
- [ ] ProposalState TypedDict (api/models/state.py) — all fields
- [ ] Agent 1: Analyst — extract requirements, compliance, ambiguities, risks
- [ ] Agent 2: Architect — tech stack, module breakdown, prototype mapping
- [ ] Agent 3: Estimator — cost estimates, MoSCoW priority, 3 strategies
- [ ] LangGraph orchestrator — ANALYZE → ARCHITECT → ESTIMATE → COMPLETE
- [ ] Agent system prompts in api/prompts/
- [ ] Streaming: agents yield messages via callback as they process

### Backend — API Routes
- [ ] POST /api/session/{id}/start-analysis — triggers orchestrator
- [ ] GET /api/session/{id}/stream — SSE agent debate stream
- [ ] POST /api/session/{id}/intervene — preset intervention injection
- [ ] POST /api/session/{id}/ask-back — user answers ambiguity question

### Frontend — War Room Page
- [ ] 3 agent cards: Analyst, Architect, Estimator (with status icons)
- [ ] Active agent pulsing glow animation
- [ ] Debate stream: chat-like message feed from SSE
- [ ] Agent messages colored by agent
- [ ] Risk flag cards (red-bordered alerts)
- [ ] Ask-back cards with clickable option buttons
- [ ] Preset intervention buttons: Optimize MVP, Reduce Cost, Mobile-First, Prioritize Speed
- [ ] Confidence scores sidebar (updating live)
- [ ] Auto-scroll to latest message
- [ ] "View Strategies" button on phase_complete
- [ ] Dark theme (mission control)

## 3. Strategies (Phase 3: Triple Strike)
### Backend
- [ ] GET /api/session/{id}/strategies — 3 strategies + confidence scores
- [ ] POST /api/session/{id}/select-strategy — save selection
- [ ] POST /api/session/{id}/generate-living — generate Living Proposal data

### Frontend — Strategies Page
- [ ] 3 strategy cards: Conservative (blue), Balanced (green/recommended), Aggressive (red)
- [ ] Each card: total cost, timeline weeks, team size, key bullets
- [ ] Confidence radar — horizontal bar chart (Recharts)
- [ ] Color coding: green >80%, yellow 50-80%, red <50%
- [ ] "Select & Generate Living Proposal" button
- [ ] Staggered slide-in entrance animation (motion)

## 4. Living Proposal (Phase 4: Interactive Client View)
### Backend
- [ ] GET /api/p/{slug} — full proposal data (features, costs, prototype config)
- [ ] POST /api/p/{slug}/toggle — toggle feature, dependency cascade, recalculate
- [ ] POST /api/p/{slug}/discuss — client asks AI question
- [ ] GET /api/p/{slug}/prototype — prototype config
- [ ] Dependency engine: parent/child cascade, cost recalculation
- [ ] Impact generator: business impact notes per feature
- [ ] Discussion AI: GPT-4o-mini responses in proposal context

### Frontend — Living Proposal Page (Client View)
- [ ] Light theme, clean professional design
- [ ] Two-column layout (desktop), stacked (mobile)
- [ ] Left: Scope Configurator — collapsible modules (Accordion)
- [ ] Module master toggles + individual feature toggles (Switch)
- [ ] Locked features with lock icon
- [ ] Animated impact note cards on toggle (AnimatePresence)
- [ ] Cost per feature in muted text
- [ ] Right top: Live Dashboard — animated cost counter, timeline, team size
- [ ] Phase breakdown bar chart (Recharts)
- [ ] Right bottom: Live Prototype in PhoneFrame
- [ ] Discussion thread below both columns

### WebSocket
- [ ] /ws/proposal/{slug}/client — real-time updates on toggle
- [ ] /ws/proposal/{slug}/team — presales team sees client activity

## 5. Prototype System
- [ ] PhoneFrame component (iPhone CSS wrapper, 375x812px)
- [ ] PrototypeRenderer — reads config JSON, renders active screen
- [ ] BottomTabNav — tab navigation between screens
- [ ] Template: SplashScreen
- [ ] Template: LoginScreen
- [ ] Template: SignUpForm
- [ ] Template: OnboardingSteps
- [ ] Template: HomeDashboard
- [ ] Template: SearchFilterList
- [ ] Template: MapViewScreen
- [ ] Template: DetailProfile
- [ ] Template: BookingFlow
- [ ] Template: PaymentScreen
- [ ] Template: ChatThread
- [ ] Template: ProfileEdit
- [ ] Screens disappear when feature toggled OFF
- [ ] Prototype mapper service: AI maps modules → template IDs + props

## 6. Analytics Dashboard (Creator View)
### Backend
- [ ] GET /api/proposals/{id}/analytics — aggregated engagement data
- [ ] GET /api/proposals/{id}/insights — AI-generated insight summary
- [ ] GET /api/proposals/{id}/export/pdf — PDF export (WeasyPrint)
- [ ] Analytics event logging on every client interaction

### Frontend — Analytics Page
- [ ] Stats row: total views, total time spent, last viewed
- [ ] Engagement heatmap: module name, view count, time spent, toggle count
- [ ] Toggle history feed: timestamp, ON/OFF, feature name, cost impact
- [ ] AI insight card: summary of client behavior + recommendation
- [ ] WebSocket: live updates from team channel
- [ ] Dark theme

## 7. Competitive Intelligence
- [ ] GET /api/session/{id}/intel — client intelligence brief
- [ ] Web search for client context
- [ ] Job post scanning for tech signals

## 8. Landing Page
- [ ] Homepage at / with headline, subheadline, "Get Started" button
- [ ] Dark theme consistent with creator views

## 9. Demo Mode
- [ ] DEMO_MODE=true env var support
- [ ] Pre-cached AI responses in data/demo_cache/
- [ ] Cached: agent analysis, strategies, impact notes, prototype config
- [ ] Cached: discussion AI responses

## 10. Polish & UX
- [ ] Loading skeletons for async data
- [ ] Error states with friendly messages
- [ ] Responsive layout (desktop priority for demo)
- [ ] Consistent dark theme across creator views
- [ ] Consistent light theme across client views
- [ ] Subtle grid background on dark pages
- [ ] Smooth motion animations throughout

## 11. Deployment
- [ ] Frontend deployed to Vercel
- [ ] Backend deployed to Railway
- [ ] Environment variables configured on both platforms
- [ ] CORS updated for production URLs
- [ ] WebSocket working in production
- [ ] SSE working in production (no buffering issues)
- [ ] Full flow tested on deployed URLs

## 12. Sample Data & Testing
- [x] Sample test PDF created
- [ ] Full demo RFP #1 (health/wellness platform, 6-8 modules)
- [ ] Demo RFP #2 (simpler, backup)
- [ ] Full flow tested: Upload → War Room → Strategies → Living Proposal → Analytics
- [ ] Two-browser test: creator + client views simultaneously
- [ ] Backup demo video recorded
