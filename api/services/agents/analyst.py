from typing import AsyncGenerator

from config import PROMPTS_DIR
from services.agents._llm import call_llm_streaming, extract_json


def _load_prompt() -> str:
    return (PROMPTS_DIR / "analyst.txt").read_text()


async def run_analyst(rfp_text: str, interventions: list[dict] | None = None) -> AsyncGenerator[dict, None]:
    """Run The Analyst agent. Yields SSE-compatible event dicts."""

    system_prompt = _load_prompt()

    # Inject interventions if any
    user_content = f"Here is the RFP document to analyze:\n\n{rfp_text}"
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    yield {"event": "agent_start", "agent": "analyst", "status": "Analyzing requirements..."}

    full_response = ""
    async for chunk in call_llm_streaming(system_prompt, user_content):
        full_response += chunk
        yield {"event": "agent_stream", "agent": "analyst", "chunk": chunk}

    # Parse the JSON output
    try:
        parsed = extract_json(full_response)

        # Emit single consolidated insight block
        insight_text = _build_insights(parsed)
        yield {"event": "agent_insight", "agent": "analyst", "text": insight_text}

        # Emit risk flags (deduplicated by description)
        seen_risks = set()
        for risk in parsed.get("risks", []):
            desc = risk.get("description", "")
            if desc and desc not in seen_risks:
                seen_risks.add(desc)
                yield {
                    "event": "agent_flag",
                    "agent": "analyst",
                    "type": "risk",
                    "severity": risk.get("severity", "medium"),
                    "message": desc,
                    "page_ref": risk.get("page"),
                }

        yield {"event": "agent_done", "agent": "analyst", "status": "Analysis complete", "result": parsed}
    except Exception:
        yield {
            "event": "agent_insight",
            "agent": "analyst",
            "text": "Completed analysis (unstructured output)",
        }
        yield {"event": "agent_done", "agent": "analyst", "status": "Analysis complete (raw)", "result": {"raw": full_response}}


def _build_insights(parsed: dict) -> str:
    """Build a single formatted insight block from parsed analyst output."""
    bullets = []

    reqs = parsed.get("requirements", [])
    if reqs:
        func = sum(1 for r in reqs if r.get("type") == "functional")
        nonfunc = len(reqs) - func
        bullets.append(f"Extracted {len(reqs)} requirements — {func} functional, {nonfunc} non-functional")

    compliance = parsed.get("compliance_needs", [])
    if compliance:
        bullets.append(f"Compliance required: {', '.join(compliance)}")

    ambiguities = parsed.get("ambiguities", [])
    if ambiguities:
        high = sum(1 for a in ambiguities if a.get("severity") == "high")
        parts = [f"Found {len(ambiguities)} ambiguities"]
        if high:
            parts.append(f"{high} high-severity")
        bullets.append(" — ".join(parts))

    budget = parsed.get("budget_signals", {})
    if budget.get("detected"):
        notes = budget.get("notes", "")
        bullets.append(f"Budget signal detected: {notes}" if notes else "Budget signals detected in RFP")

    timeline = parsed.get("timeline_signals", {})
    if timeline.get("detected"):
        notes = timeline.get("notes", "")
        bullets.append(f"Timeline signal: {notes}" if notes else "Timeline signals detected in RFP")

    summary = parsed.get("summary", "")
    if summary:
        bullets.append(summary)

    lines = ["Requirements Analysis"]
    for b in bullets:
        lines.append(f"- {b}")
    return "\n".join(lines)


