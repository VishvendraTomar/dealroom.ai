# Presales design notes

## Which customer should use this?

Start with software agencies that receive a mix of vague enquiries and detailed requests for proposals. Their first decision is whether to spend engineering time on a quote. A small team can test the workflow on historical briefs before connecting a CRM.

## One example to walk through

A buyer asks for payroll export in six weeks with a $12,000 cap. The sample profile accepts backend integrations starting at $8,000 and four weeks. That gets the brief into review. It does not promise delivery for $12,000.

Suppose the estimator flags a large module and asks to defer optional color tags. The architect can rebut or concede. A concession opens a review with both prices. Only explicit approval changes the balanced quote. The reviewer can decline or wait five minutes to retain the original scope.

## What happens at each boundary

| Boundary | Decision and failure behavior |
| --- | --- |
| [Lead import](../api/services/intake.py) | Store the source ID, deal and brief together. A unique key prevents duplicate imports. Different content under an existing key requires review. |
| [Qualification](../api/routes/deals.py) | GET `/api/deals/{id}/qualification` reports the current decision. POST `/api/deals/{id}/analyze` can return `review_required`. Resubmit with the same service and the current `review_id` to acknowledge the reasons. Changes to the brief, sources, limits or policy invalidate that acknowledgement. This is a workflow check, not authentication. |
| [Risk review](../api/services/agents/orchestrator.py) | Preserve the original severity. Pass mitigation notes to the critic. A failed model response cannot manufacture a concession. |
| [Scope review](../api/services/agents/review.py) | Check whether the largest module represents at least 35% of balanced development hours. Consider only its largest should-have feature. Skip ambiguous names, required features and changes that affect another package's price or scope. |
| Pricing | Rebuild the candidate through the existing calculator. Model text never sets the price. The three packages may cross in price or duration because each uses its own assumptions. |
| Approval | Save feature ID, original and proposed prices and outcome with the estimate. Reject duplicate or stale answers. The critic sees the chosen scope. The War Room waits for a committed analysis before showing strategies. |

Source IDs identify opportunities only within a source. The same project arriving through a different channel may need manual reconciliation. The pre-check may call the provider to suggest missing numbers. A passing qualification is not a feasibility guarantee. Dependency review still requires a human.

## Next steps

Measure qualified meetings per reviewed lead, cost per brief and time to first proposal. Evaluate missed opportunities using a sample of declined leads. Add a permissioned discovery feed only after agreeing on buying signals and how to verify them.

## Before publishing or hosting

- Inspect tracked files and Git history for credentials, uploaded documents, cached responses, internal pricing, project examples and contact details. Replace private material with fictional examples and rotate exposed credentials. Ignoring a path only affects untracked files.
- Confirm team attribution and redistribution rights before adding a license.
- Before hosting, add authenticated workspace access, expiring proposal links, restricted URL ingestion and upload limits. Test that one workspace cannot read or change another's proposals.
- Session work currently runs in process. Move long-running analysis to a durable worker with retries and checkpoints before scaling to multiple instances. Verify that restarting a worker does not duplicate a quote or lose a pending buyer decision.
