# dealroom.ai

DealRoom helps software teams find project requests, check the buyer’s needs and turn an approved opportunity into a costed, interactive proposal.

Started as a team project at a 24-hour GeekyAnts hackathon, where it placed second. GeekyAnts later adopted the idea for inbound lead qualification. This repository shows the hackathon implementation and follow-up work. It does not reproduce the live website deployment.

## Find and review prospects

Open **Dashboard → Prospects → Load sample leads** with the app running. Review a fictional buyer’s request and company context, edit the outreach draft, then approve it to create a deal. Nothing is emailed.

```mermaid
flowchart TD
    A["Scheduled search"] --> B["Check quoted buyer request and match service"]
    B --> C["Look for a second company source"]
    C --> D["Draft a specific offer and question"]
    D --> E{"Human review"}
    E -->|Approve| F["Create deal for qualification"]
    E -->|Dismiss| G["Keep out of the pipeline"]
```

For live discovery, configure Brave Search and OpenRouter and run `python scout.py --every-hours 24` from `api/`. The default query looks for software partners in workforce management, payroll integration and automation. [Setup, sample data and limitations](docs/discovery.md).

## Try three leads in under a minute

Run the standalone qualification demo with Python 3.11+ from the repository root. It uses fictional companies and needs no API key.

```sh
python demo/qualify.py
python -m unittest discover -s demo
```

| Incoming request | Decision | Reason |
| --- | --- | --- |
| Cedar Shifts wants a payroll export | Ready for analysis | Backend integration fits the catalog and the client has $12,000 and six weeks. |
| Orbit Staffing wants timesheet approvals | Ask first | The client hasn't shared a budget. |
| Birch Retail wants a roster sync | Review scope | $4,000 and two weeks fall below both minimums. |

Change the service list, minimum budget or delivery window in [sample.json](demo/sample.json), then run `python demo/qualify.py demo/sample.json`. The thresholds are fictional. Passing them means a brief merits analysis. Only a scoped estimate can establish feasibility.

The [demo](demo/qualify.py) and the web app share the [same policy](api/services/qualification.py). The app reads its service list from the company profile. Set optional positive integers `MINIMUM_PROJECT_USD` and `MINIMUM_PROJECT_WEEKS` in `api/.env` to enforce your own floors. No fictional minimums are imposed on live deals.

## Bring in an opportunity

A form or CRM can submit one lead to a local API. This step requires no model call.

```sh
curl -X POST http://localhost:8000/api/leads \
  -H 'Content-Type: application/json' \
  -d '{"source":"website","external_id":"request-42","company":"Cedar Shifts","project":"Payroll export","service":"Enterprise Solutions","brief":"Export approved shifts to payroll and flag duplicates.","budget_usd":12000,"weeks_available":6}'
```

Open `http://localhost:3000/deals/<deal_id>` using the returned ID. Repeating the identical request returns the same deal. Reusing the same source and ID with changed content returns HTTP 409 for review. New project requests need their own external IDs. The prospect inbox uses the same import path on approval.

## From brief to proposal

```mermaid
flowchart TD
    A["Inbound lead, files, notes or links"] --> B["Check service fit, budget and timeline"]
    B --> C["Analyst extracts needs and ambiguities"]
    C --> D["Architect groups work into modules"]
    D --> E{"Feasible within constraints?"}
    E -->|Ask for a decision| F["Review scope or constraints"]
    F --> G["Estimate features and apply pricing rules"]
    E -->|Proceed| G
    G --> H["Review risks and compare strategies"]
    H --> I["Interactive proposal and prototype"]
```

For example, a staffing company wants approved shifts exported to payroll. A useful question is what happens when a manager corrects hours after export. A one-way CSV export and a correction workflow have different costs. A reviewer should settle that question before sharing a price.

### What the agents do

The [Python orchestrator](api/services/agents/orchestrator.py) controls the order of work. The architect can challenge the analyst, and the estimator can challenge the architect. A fourth agent reviews the final scope after the human decision. The War Room streams events and accepts human input.

| Decision | How it works | Where to look |
| --- | --- | --- |
| What did the client ask for? | Combine ready sources, extract requirements and flag missing information. | [Intake](api/routes/deals.py) · [Analyst](api/services/agents/analyst.py) |
| What should we build? | Group features into modules and check whether the minimum scope fits. | [Architect](api/services/agents/architect.py) · [Feasibility](api/services/feasibility_checker.py) |
| What will it cost? | The model proposes feature hours. Python applies pricing and overhead rules. Changing the hours can still change the quote. | [Estimator](api/services/agents/estimator.py) · [Calculations](api/services/calculation_engine.py) |
| What might we have missed? | Review assumptions and record challenges, replies and resolutions. A human can approve a specific deferral after seeing both prices. | [Devil's advocate](api/services/agents/devils_advocate.py) |
| What can the client explore? | Feature selections update totals and mapped prototype screens using predefined templates. | [Proposal routes](api/routes/living_proposal.py) · [Templates](web/src/components/prototype/templates) |

The [win score](api/services/win_probability.py) uses hand-written rules. Treat it as a review cue. It has no demonstrated calibration against closed deals.

## Run the full app locally

Use Python 3.11+, Node.js 22 and pnpm. The API uses FastAPI and SQLite. The Next.js frontend defaults to localhost ports 8000 for the API and 3000 for the UI.

```sh
cd api
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Set `OPENROUTER_API_KEY` in `api/.env` and keep `DEMO_MODE=false`. From the same terminal run `python -m uvicorn main:app --port 8000`. Check [API health](http://localhost:8000/health).

In a second terminal from the repository root run:

```sh
cd web
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Create a deal and add the fictional payroll brief above as a text source. Enter budget and timeline, start analysis, then review the options before sharing anything.

**Use synthetic briefs for local evaluation.** Live analysis sends content to a model provider and can incur charges. Demo mode allows replay of matching fixtures when no constraints or interventions are present. A cache miss can still call the provider. New runs no longer write demo fixtures. The app still stores deal data locally.

## Verify the workflow

From the repository root, with API dependencies installed, run:

```sh
python -m unittest discover -s demo
(cd api && python -m unittest discover -s tests)
```

Tests use synthetic leads, in-memory SQLite, the pricing engine and simulated model responses. They cover duplicate intake, review decisions, timeouts, failed saves and the handoff from an approved price to the interactive proposal.

Run one API worker locally. Sessions and pending questions live in memory. Do not expose this unauthenticated demo as a public intake endpoint.

See [design notes and release checks](docs/presales.md) for decision rules, failure handling and remaining work.
