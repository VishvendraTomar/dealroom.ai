# Presales design notes

## Which customer should use this?

Start with software agencies that receive a mix of vague enquiries and detailed requests for proposals. Their first decision is whether to spend engineering time on a quote. A small team can test the workflow on historical briefs before connecting a CRM.

## One example to walk through

A buyer asks for payroll export in six weeks with a $12,000 cap. The sample profile accepts backend integrations starting at $8,000 and four weeks. That gets the brief into review. It does not promise delivery for $12,000.

Suppose the architect assumes a CSV file and the estimator asks whether corrections must sync automatically. Today the debate records a response. A better flow would store the original assumption, the buyer's answer, affected feature IDs and who approved the change. Recalculate only after approval. If the revised price exceeds the cap, offer a smaller scope or ask the buyer to revisit the cap.

A useful regression test would accept a new correction feature, verify a single price change, then replay the approval and verify that the feature is charged only once.

## Why the implementation looks this way

- **Rules before models.** A missing budget is easy to detect in structured data. Ask for it explicitly. Use a model when the source is ambiguous and preserve the source quote for review.
- **Fixed sequence with limited debate.** Each agent needs the preceding output. A fixed order makes failures easier to locate. A challenge is useful when it changes a decision or surfaces an open question.
- **Keep arithmetic in code.** Version the pricing inputs with each estimate. Test identical feature hours against the same rates and expect identical totals. Compare estimated hours with actual delivery hours separately.
- **Keep replay explicit.** The old cache used only the brief text. Two identical briefs with different constraints could share a result. Replay is now limited to unconstrained demo requests and existing fixtures. For live use, retain a proposal version per customer and input revision.

## Moving from inbound briefs to prospect discovery

Start with a single approved source of project requests. Save the source URL, date, company domain, project summary and evidence of buying intent. Merge repeated listings of the same project while keeping distinct projects for the same company. Route missing budgets to a human for follow-up.

Measure qualified meetings per reviewed lead, missed opportunities from a sample of rejected leads, cost per reviewed brief and time to first proposal. Compare against manual review before expanding sources or automating outreach.

## Before publishing or hosting

- Inspect tracked files and Git history for credentials, uploaded documents, cached responses, internal pricing, project examples and contact details. Replace private material with fictional examples and rotate exposed credentials. Ignoring a path only affects untracked files.
- Confirm team attribution and redistribution rights before adding a license.
- Before hosting, add authenticated workspace access, expiring proposal links, restricted URL ingestion and upload limits. Test that one workspace cannot read or change another's proposals.
- Session work currently runs in process. Move long-running analysis to a durable worker with retries and checkpoints before scaling to multiple instances. Verify that restarting a worker does not duplicate a quote or lose a pending buyer decision.
