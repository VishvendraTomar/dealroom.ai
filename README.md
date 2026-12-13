# dealroom.ai

A presales tool for software teams. Give it a client brief and it drafts a scope, compares delivery options and builds a clickable proposal that shows how feature choices affect cost.

Started as a team project at a 24-hour GeekyAnts hackathon, where it placed second. GeekyAnts later adopted the idea for inbound lead qualification. This repository shows the hackathon implementation and follow-up work. It does not reproduce the live website deployment.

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

The [demo](demo/qualify.py) runs separately from the web app. The app starts with an existing opportunity. Finding prospects and sending outreach are future work.

## From brief to proposal

```mermaid
flowchart TD
    A["Files, notes and links"] --> B["Check budget and timeline"]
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

The [Python orchestrator](api/services/agents/orchestrator.py) controls the order of work. The architect can challenge the analyst, and the estimator can challenge the architect. A fourth agent reviews risks while the estimator's challenge is being handled. The War Room streams events and accepts human input.

| Decision | How it works | Where to look |
| --- | --- | --- |
| What did the client ask for? | Combine ready sources, extract requirements and flag missing information. | [Intake](api/routes/deals.py) · [Analyst](api/services/agents/analyst.py) |
| What should we build? | Group features into modules and check whether the minimum scope fits. | [Architect](api/services/agents/architect.py) · [Feasibility](api/services/feasibility_checker.py) |
| What will it cost? | The model proposes feature hours. Python applies pricing and overhead rules. Changing the hours can still change the quote. | [Estimator](api/services/agents/estimator.py) · [Calculations](api/services/calculation_engine.py) |
| What might we have missed? | Review assumptions and record challenges, replies and resolutions. A recorded concession does not guarantee a revised estimate. | [Devil's advocate](api/services/agents/devils_advocate.py) |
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

## Next engineering milestones

1. Connect qualification to deal intake and record the reason for each decision. Ask for missing details before running expensive agents.
2. Make accepted scope changes update the feature list, rerun pricing and show the price difference for approval.
3. Add a permissioned lead source, deduplicate by company and opportunity, and track which leads reach a meeting or a signed deal.

See [design notes and release checks](docs/presales.md) for tradeoffs and test cases.
