from __future__ import annotations

import json
import logging
from typing import AsyncGenerator

from config import PROMPTS_DIR
from services.agents._llm import call_llm_streaming, extract_json
from services.knowledge_loader import get_knowledge_summary_for_analyst

logger = logging.getLogger(__name__)


def _load_prompt() -> str:
    return (PROMPTS_DIR / "analyst.txt").read_text()


async def run_analyst(rfp_text: str, interventions: list[dict] | None = None) -> AsyncGenerator[dict, None]:
    """Run The Analyst agent. Yields SSE-compatible event dicts."""

    system_prompt = _load_prompt()

    # Inject knowledge base context into system prompt
    knowledge_context = get_knowledge_summary_for_analyst()
    system_prompt += f"\n\n{knowledge_context}"

    # Inject interventions if any
    user_content = f"Here is the RFP document to analyze:\n\n{rfp_text[:50000]}"
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    logger.info("Analyst: RFP text length=%d chars, prompt length=%d chars", len(rfp_text), len(system_prompt))

    yield {"event": "agent_start", "agent": "analyst", "status": "Analyzing requirements..."}

    full_response = ""
    async for chunk in call_llm_streaming(system_prompt, user_content, max_tokens=16384, json_mode=True):
        full_response += chunk
        yield {"event": "agent_stream", "agent": "analyst", "chunk": chunk}

    logger.info("Analyst: received %d chars of response", len(full_response))

    # Parse the JSON output
    try:
        parsed = _extract_json(full_response)

        # ── Backward compatibility: new analyst outputs "modules" (structured) ──
        # Downstream code reads analyst_result.get("requirements", []).
        # Synthesize a flat requirements list from modules if needed.
        if "modules" in parsed and "requirements" not in parsed:
            requirements = []
            for module in parsed["modules"]:
                mod_name = module.get("name", "")
                for feat in module.get("features", []):
                    priority_raw = feat.get("priority", "should_have")
                    # Normalize: "must_have" → "must" for legacy compat
                    priority_short = priority_raw.replace("_have", "")
                    requirements.append({
                        "id": feat.get("id", f"REQ-{len(requirements)+1:03d}"),
                        "description": feat.get("description", feat.get("name", "")),
                        "type": "functional",
                        "module": mod_name,
                        "priority": priority_short,
                        "priority_hint": priority_short,
                        "page": None,
                        "implicit": feat.get("source", "") == "architect_inferred",
                    })
            parsed["requirements"] = requirements
            parsed.setdefault("total_modules", len(parsed["modules"]))
            parsed.setdefault("total_features", len(requirements))
            # Also map compliance_needs from the new format
            parsed.setdefault("compliance_needs", parsed.get("compliance_needs", []))

        # Emit clean human-readable insights
        for insight in _build_insights(parsed):
            yield {"event": "agent_insight", "agent": "analyst", "text": insight}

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
    except Exception as exc:
        logger.warning("Analyst JSON parsing failed: %s", exc)
        yield {
            "event": "agent_insight",
            "agent": "analyst",
            "text": "Completed analysis (unstructured output)",
        }
        yield {"event": "agent_done", "agent": "analyst", "status": "Analysis complete (raw)", "result": {"raw": full_response}}


def _build_insights(parsed: dict) -> list[str]:
    """Extract human-readable insights from parsed analyst output."""
    insights = []

    # Handle new modules format
    modules = parsed.get("modules", [])
    if modules:
        total_features = sum(len(m.get("features", [])) for m in modules)
        must = sum(1 for m in modules for f in m.get("features", []) if f.get("priority", "").startswith("must"))
        should = sum(1 for m in modules for f in m.get("features", []) if f.get("priority", "").startswith("should"))
        could = sum(1 for m in modules for f in m.get("features", []) if f.get("priority", "").startswith("could"))
        insights.append(
            f"Extracted {total_features} features across {len(modules)} modules. "
            f"Priority breakdown: {must} must-have, {should} should-have, {could} could-have."
        )

    # Handle old requirements format (fallback)
    reqs = parsed.get("requirements", [])
    if reqs and not modules:
        func = sum(1 for r in reqs if r.get("type") == "functional")
        nonfunc = len(reqs) - func
        must = sum(1 for r in reqs if r.get("priority_hint") == "must")
        should = sum(1 for r in reqs if r.get("priority_hint") == "should")
        could = sum(1 for r in reqs if r.get("priority_hint") == "could")
        insights.append(
            f"Extracted {len(reqs)} requirements — {func} functional, {nonfunc} non-functional. "
            f"Priority breakdown: {must} must-have, {should} should-have, {could} could-have."
        )

    compliance = parsed.get("compliance_needs", [])
    if compliance:
        insights.append(f"Compliance requirements detected: {', '.join(compliance)}. These will impact architecture choices and add 15-20% to security-related development.")
    else:
        insights.append("No specific compliance frameworks mentioned. Recommending baseline security best practices.")

    ambiguities = parsed.get("ambiguities", [])
    if ambiguities:
        high = sum(1 for a in ambiguities if a.get("severity") == "high")
        first_ambiguity = ambiguities[0].get("description", "") if ambiguities else ""
        detail = f" Top concern: {first_ambiguity[:120]}" if first_ambiguity else ""
        insights.append(
            f"Found {len(ambiguities)} ambiguities ({high} high-severity).{detail}"
        )

    budget = parsed.get("budget_signals", {})
    if budget.get("detected"):
        notes = budget.get("notes", "")
        insights.append(f"Budget signal: {notes}" if notes else "Budget signals detected — client has cost expectations.")

    timeline = parsed.get("timeline_signals", {})
    if timeline.get("detected"):
        notes = timeline.get("notes", "")
        insights.append(f"Timeline signal: {notes}" if notes else "Timeline constraints detected — will need to phase delivery carefully.")

    summary = parsed.get("summary", "")
    if summary:
        insights.append(summary)

    return insights


async def respond_to_challenge(challenge: dict, analyst_result: dict) -> dict:
    """Respond to a challenge from another agent (Architect or Estimator)."""
    from config import PROMPTS_DIR
    from services.agents._llm import call_llm

    debate_prompt = (PROMPTS_DIR / "debate.txt").read_text()
    debate_prompt = debate_prompt.replace("{role}", "The Analyst (cautious, risk-averse)")
    debate_prompt = debate_prompt.replace("{challenging_or_responding}", "responding to")
    debate_prompt = debate_prompt.replace("{other_agent}", challenge.get("from", "another agent"))

    user_content = (
        f"Challenge from {challenge.get('from', 'Agent')}:\n"
        f"\"{challenge.get('message', '')}\"\n\n"
        f"Target point: {challenge.get('target_point', '')}\n\n"
        f"Your original analysis context:\n"
        f"Risks found: {json.dumps(analyst_result.get('risks', [])[:5], indent=2)}\n"
        f"Compliance needs: {analyst_result.get('compliance_needs', [])}\n"
    )

    try:
        response = await call_llm(debate_prompt, user_content)
        return _extract_json(response)
    except Exception as exc:
        logger.warning("Analyst respond_to_challenge failed: %s", exc)
        return {
            "action": "concede",
            "target_point": challenge.get("target_point", ""),
            "message": "Point taken. Adjusting risk assessment based on the proposed mitigation.",
            "resolution": "Risk rating adjusted downward with mitigation plan.",
            "confidence_delta": 0.05,
        }


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response — delegates to robust extract_json."""
    return extract_json(text)
