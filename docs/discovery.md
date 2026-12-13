# Prospect discovery

DealRoom looks for software project requests. Each candidate needs a named buyer, a quoted request and a service from the agency catalog. A reviewer decides whether it deserves a deal.

## Try the complete review flow

Start the [API and frontend](../README.md#run-the-full-app-locally). Open [Prospects](http://localhost:3000/prospects) from the dashboard and click **Load sample leads**. This uses fictional provider results and costs nothing. Existing reviews survive repeat scans.

1. Compare the buying signal and the second source. Check the original deadline, company identity and contact rules before treating a lead as active.
2. Edit the subject and message. Save the draft or dismiss it. Dismissed requests remain available to restore.
3. **Approve & create deal** saves the draft and a new deal in one database transaction. Open **Approved** to copy the draft or enter the deal. No message is sent.
4. In the deal, confirm service, budget and deadline. Missing constraints remain unknown until review. The source quote enters the brief. The second source stays separate from client requirements.

## Run live discovery

Use the API virtual environment and run commands inside `api/`. Put credentials only in `api/.env`. Use a [Brave Search API](https://api-dashboard.search.brave.com/api-reference/web/search/get) subscription suitable for your use and retention of snippets, and [OpenRouter](https://openrouter.ai/) for structured extraction.

```dotenv
BRAVE_SEARCH_API_KEY=
OPENROUTER_API_KEY=
PROSPECT_QUERY='("request for proposals" OR "seeking a partner") ("payroll integration" OR "workforce management" OR "workflow automation")'
```

| Command | Behavior |
| --- | --- |
| `python scout.py --demo` | Load the three fictional requests from the command line. |
| `python scout.py` | Perform one live pass and print counts. A failed scan exits with a nonzero status. |
| `python scout.py --every-hours 24` | Scan immediately, then wait 24 hours after each pass. Stop with Ctrl+C. |

Run one polling worker or schedule the single-pass command. Point the worker and API at the same database. The web app only triggers sample scans. The worker requires explicit startup to spend provider credits. Refresh the inbox after a scan.

## Trust and failure boundaries

- [Search and extraction](../api/services/intel.py) request up to 12 results with a past-month freshness filter. A recent page change does not establish an open deadline. Public result titles, URLs, snippets and the service catalog go to the model. The worker skips extraction when search returns nothing.
- The model proposes a buyer, evidence quote and service. Code checks the source index, literal text match and service catalog. This proves the text appeared in the snippet. It cannot establish that a company is the buyer or that the request is genuine.
- Each new candidate gets one additional company search. A different URL that mentions the company supplies context. It may refer to a namesake. An unavailable second source is marked for manual verification. Search rate limits and transient errors get up to two retries.
- A draft combines the buying signal with a proposed deliverable and a question chosen by topic. There is no address guessing, mailbox integration or scheduled sending.
- One canonical listing URL per mode is retained. Tracking parameters and fragments are ignored. Separate sites can still list the same project. Updated content at an existing URL requires manual review. Review versions protect edits in competing tabs.
- The local app has no authentication. Use a private environment. The sample records are clearly labeled and can be promoted to test deals. Keep the API, database and provider keys off the public internet.

Run `python -m unittest discover -s tests -v` from `api/`. The tests use in-memory SQLite and simulated search and model responses.
