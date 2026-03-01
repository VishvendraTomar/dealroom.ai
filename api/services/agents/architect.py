from __future__ import annotations

import json
import logging
from typing import AsyncGenerator

from config import PROMPTS_DIR
from services.agents._llm import call_llm_streaming, extract_json
from services.knowledge_loader import get_knowledge_summary_for_architect

logger = logging.getLogger(__name__)


def _load_prompt() -> str:
    return (PROMPTS_DIR / "architect.txt").read_text()


async def run_architect(
    rfp_text: str,
    analyst_result: dict,
    interventions: list[dict] | None = None,
) -> AsyncGenerator[dict, None]:
    """Run The Architect agent. Yields SSE-compatible event dicts."""

    system_prompt = _load_prompt()

    # Inject knowledge base context into system prompt
    knowledge_context = get_knowledge_summary_for_architect()
    system_prompt += f"\n\n{knowledge_context}"

    # Prefer structured modules if available (new analyst format), fallback to flat requirements
    analyst_modules = analyst_result.get("modules", [])
    if analyst_modules:
        user_content = (
            f"RFP Summary:\n{analyst_result.get('summary', '')}\n\n"
            f"Analyst's Module/Feature Breakdown:\n{json.dumps(analyst_modules, indent=2)}\n\n"
            f"Compliance Needs: {analyst_result.get('compliance_needs', [])}"
        )
    else:
        user_content = (
            f"RFP Summary:\n{analyst_result.get('summary', '')}\n\n"
            f"Extracted Requirements:\n{json.dumps(analyst_result.get('requirements', []), indent=2)}\n\n"
            f"Compliance Needs: {analyst_result.get('compliance_needs', [])}"
        )
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    logger.info("Architect: user_content length=%d chars", len(user_content))

    yield {"event": "agent_start", "agent": "architect", "status": "Designing solution..."}

    full_response = ""
    async for chunk in call_llm_streaming(system_prompt, user_content, max_tokens=16384, json_mode=True):
        full_response += chunk
        yield {"event": "agent_stream", "agent": "architect", "chunk": chunk}

    logger.info("Architect: received %d chars of response", len(full_response))

    # Parse JSON first — separate from insights so a crash in insights doesn't lose parsed data
    parsed = None
    try:
        parsed = _extract_json(full_response)
    except Exception as exc:
        logger.warning(
            "Architect JSON parsing failed: %s | Response length: %d chars | Tail: %s",
            exc, len(full_response), full_response[-300:] if full_response else "(empty)",
        )

    if parsed:
        # Emit insights (non-critical, catch errors separately)
        try:
            for insight in _build_insights(parsed):
                yield {"event": "agent_insight", "agent": "architect", "text": insight}
        except Exception as insight_err:
            logger.warning("Architect insights generation failed: %s", insight_err)

        yield {"event": "agent_done", "agent": "architect", "status": "Architecture complete", "result": parsed}
    else:
        yield {
            "event": "agent_insight",
            "agent": "architect",
            "text": "Completed architecture design (unstructured output)",
        }
        yield {"event": "agent_done", "agent": "architect", "status": "Architecture complete (raw)", "result": {"raw": full_response}}


def _build_insights(parsed: dict) -> list[str]:
    """Extract human-readable insights from parsed architect output."""
    insights = []

    tech = parsed.get("tech_stack", {})
    if tech:
        # Handle both nested format (new prompt) and flat format (old prompt)
        def _tech_label(val):
            if isinstance(val, dict):
                return val.get("framework", val.get("primary", val.get("cloud", "")))
            return str(val) if val else ""

        fe = _tech_label(tech.get("frontend", ""))
        be = _tech_label(tech.get("backend", ""))
        db = _tech_label(tech.get("database", ""))
        infra = _tech_label(tech.get("infrastructure", ""))
        stack_parts = [p for p in [fe, be, db, infra] if p]
        if stack_parts:
            insights.append(f"Tech stack selected: {' · '.join(stack_parts)}")
        # Reasoning can be top-level or in frontend/backend sub-objects
        reasoning = tech.get("reasoning", "")
        if not reasoning:
            for sub in (tech.get("frontend"), tech.get("backend")):
                if isinstance(sub, dict) and sub.get("reasoning"):
                    reasoning = sub["reasoning"]
                    break
        if reasoning:
            insights.append(f"Architecture rationale: {reasoning[:300]}")

    modules = parsed.get("modules", [])
    if modules:
        total_features = sum(len(m.get("features", [])) for m in modules)
        locked = sum(
            sum(1 for f in m.get("features", []) if f.get("locked"))
            for m in modules
        )
        toggleable = total_features - locked
        insights.append(
            f"Designed {len(modules)} modules with {total_features} features "
            f"({locked} core locked, {toggleable} toggleable by client)"
        )
        module_names = [m.get("name", "") for m in modules]
        if module_names:
            insights.append(f"Module architecture: {', '.join(module_names)}")

    proto = parsed.get("prototype_mapping", [])
    if proto:
        screens = list({p.get("screen_template", "") for p in proto if p.get("screen_template")})
        insights.append(
            f"Mapped {len(proto)} prototype screens for interactive preview: "
            f"{', '.join(s.replace('_', ' ').title() for s in screens[:8])}"
        )

    notes = parsed.get("architecture_notes", "")
    if notes:
        insights.append(notes[:350])

    return insights


async def challenge_analyst(analyst_result: dict, architect_result: dict) -> dict | None:
    """Review analyst's risk flags and challenge any that seem over-rated."""
    from config import PROMPTS_DIR
    from services.agents._llm import call_llm

    risks = analyst_result.get("risks", [])
    high_risks = [r for r in risks if r.get("severity") in ("high", "critical")]
    if not high_risks:
        return None  # Nothing to challenge

    debate_prompt = (PROMPTS_DIR / "debate.txt").read_text()
    debate_prompt = debate_prompt.replace("{role}", "The Architect (solution-oriented, optimistic)")
    debate_prompt = debate_prompt.replace("{challenging_or_responding}", "challenging")
    debate_prompt = debate_prompt.replace("{other_agent}", "The Analyst")

    user_content = (
        f"The Analyst flagged these HIGH risks:\n{json.dumps(high_risks, indent=2)}\n\n"
        f"Your proposed tech stack: {json.dumps(architect_result.get('tech_stack', {}), indent=2)}\n"
        f"Your modules: {[m.get('name') for m in architect_result.get('modules', [])]}\n\n"
        f"Challenge the risk you most disagree with. Propose a concrete technical mitigation."
    )

    try:
        response = await call_llm(debate_prompt, user_content)
        result = _extract_json(response)
        result["from"] = "architect"
        result["to"] = "analyst"
        return result
    except Exception as exc:
        logger.warning("Architect challenge_analyst failed: %s", exc)
        return None


async def respond_to_challenge(challenge: dict, architect_result: dict) -> dict:
    """Respond to a challenge from the Estimator about scope feasibility."""
    from config import PROMPTS_DIR
    from services.agents._llm import call_llm

    debate_prompt = (PROMPTS_DIR / "debate.txt").read_text()
    debate_prompt = debate_prompt.replace("{role}", "The Architect (solution-oriented)")
    debate_prompt = debate_prompt.replace("{challenging_or_responding}", "responding to")
    debate_prompt = debate_prompt.replace("{other_agent}", "The Estimator")

    user_content = (
        f"Challenge from The Estimator:\n"
        f"\"{challenge.get('message', '')}\"\n\n"
        f"Target: {challenge.get('target_point', '')}\n\n"
        f"Your architecture context:\n"
        f"Modules: {json.dumps([m.get('name') for m in architect_result.get('modules', [])])}\n"
        f"Tech stack: {json.dumps(architect_result.get('tech_stack', {}), indent=2)}\n"
    )

    try:
        response = await call_llm(debate_prompt, user_content)
        return _extract_json(response)
    except Exception as exc:
        logger.warning("Architect respond_to_challenge failed: %s", exc)
        return {
            "action": "concede",
            "target_point": challenge.get("target_point", ""),
            "message": "Valid point. We can phase this module into a later release to fit the budget.",
            "resolution": "Module moved to Phase 2 to reduce initial scope.",
            "confidence_delta": -0.03,
        }


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response — delegates to robust extract_json."""
    return extract_json(text)
