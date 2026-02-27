# ProposalForge Monorepo Scaffold Plan

## Step 1: Frontend — Create Next.js App
- Run `pnpm create next-app web --yes` in the project root
- Creates `/web` with TypeScript, TailwindCSS, App Router, `src/` directory

## Step 2: Frontend — Initialize ShadcnUI + Install Deps
- `cd web && pnpm dlx shadcn@latest init` (accept defaults)
- `pnpm add motion recharts lucide-react`

## Step 3: Frontend — Create Route Groups & Placeholder Pages
Each page is a simple export with the route name as heading:

**Creator routes** (`src/app/(creator)/`):
- `upload/page.tsx`
- `war-room/[id]/page.tsx`
- `strategies/[id]/page.tsx`
- `proposals/[id]/edit/page.tsx`
- `proposals/[id]/analytics/page.tsx`

**Client routes** (`src/app/(client)/`):
- `p/[slug]/page.tsx`
- `p/[slug]/prototype/page.tsx`

**Root**: Update `src/app/page.tsx` as landing placeholder

## Step 4: Frontend — Create Lib Helpers
- `src/lib/api.ts` — axios-free REST client using fetch, base URL from `NEXT_PUBLIC_API_URL`
- `src/lib/ws.ts` — WebSocket connect/disconnect/send helper using `NEXT_PUBLIC_WS_URL`
- `src/lib/sse.ts` — EventSource helper with auto-reconnect

## Step 5: Frontend — Create Hook Stubs
- `src/hooks/useWarRoom.ts`
- `src/hooks/useLiveProposal.ts`
- `src/hooks/usePrototype.ts`

## Step 6: Frontend — Create Component Directories
Create `.gitkeep` in each:
- `src/components/upload/`
- `src/components/war-room/`
- `src/components/strategies/`
- `src/components/living-proposal/`
- `src/components/prototype/`
- `src/components/prototype/templates/`
- `src/components/analytics/`
- `src/components/discussion/`

## Step 7: Frontend — Environment Variables
Create `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

## Step 8: Backend — Create Full `/api` Directory Structure
All folders with `__init__.py` files:
- `api/models/`
- `api/services/`
- `api/services/agents/`
- `api/routes/`
- `api/prompts/` (empty dir with .gitkeep)
- `api/knowledge/` (empty dir with .gitkeep)

## Step 9: Backend — `config.py`
Pydantic Settings class reading from env: `OPENROUTER_API_KEY`, `DEMO_MODE`, `DATABASE_URL` (defaults to `sqlite+aiosqlite:///./proposalforge.db`)

## Step 10: Backend — Database Models (`models/database.py`)
Async SQLAlchemy with aiosqlite:
- `proposals` — id (UUID), slug, rfp_text, client_intel, status, selected_strategy, created_at
- `analysis_state` — id, proposal_id FK, JSON columns for requirements/tech_stack/modules/strategies/risks/confidence_scores/prototype_config
- `analytics_events` — id, proposal_id FK, event_type, event_data JSON, created_at
- `discussions` — id, proposal_id FK, sender, message, ai_response, created_at
- Engine creation + `init_db()` async function

## Step 11: Backend — `models/schemas.py`
Pydantic v2 response/request models for health check (expandable later)

## Step 12: Backend — `models/state.py`
ProposalState TypedDict stub for LangGraph

## Step 13: Backend — Stub Service Files
Each returns `NotImplementedError` or pass:
- `services/parser.py`, `services/intel.py`, `services/prototype_mapper.py`
- `services/dependency_engine.py`, `services/impact_generator.py`
- `services/discussion_ai.py`, `services/analytics_engine.py`, `services/pdf_export.py`
- `services/agents/analyst.py`, `services/agents/architect.py`
- `services/agents/estimator.py`, `services/agents/orchestrator.py`

## Step 14: Backend — Stub Route Files
Each has an `APIRouter` with placeholder endpoints returning `{"status": "not_implemented"}`:
- `routes/upload.py`, `routes/session.py`, `routes/strategies.py`
- `routes/living_proposal.py`, `routes/analytics.py`, `routes/websocket.py`

## Step 15: Backend — `main.py`
- FastAPI app with CORS (allow `http://localhost:3000`)
- `GET /health` → `{"status": "ok"}`
- Include all route routers with correct prefixes
- `@app.on_event("startup")` → `init_db()`

## Step 16: Backend — `requirements.txt`
All deps, no version pins

## Step 17: Create Data Directories
- `/data/sample_rfps/.gitkeep`
- `/data/demo_cache/.gitkeep`

## Step 18: Verify
- Frontend starts on `localhost:3000` with `cd web && pnpm dev`
- Backend starts on `localhost:8000` with `cd api && pip install -r requirements.txt && uvicorn main:app --reload --port 8000`
- Backend health check returns `{"status": "ok"}`
