import json
from typing import AsyncGenerator

from config import PROMPTS_DIR
from services.agents._llm import call_llm_streaming


def _load_prompt() -> str:
    return (PROMPTS_DIR / "architect.txt").read_text()


async def run_architect(
    rfp_text: str,
    analyst_result: dict,
    interventions: list[dict] | None = None,
) -> AsyncGenerator[dict, None]:
    """Run The Architect agent. Yields SSE-compatible event dicts."""

    system_prompt = _load_prompt()

    user_content = (
        f"RFP Summary:\n{analyst_result.get('summary', '')}\n\n"
        f"Extracted Requirements:\n{json.dumps(analyst_result.get('requirements', []), indent=2)}\n\n"
        f"Compliance Needs: {analyst_result.get('compliance_needs', [])}\n\n"
        f"Full RFP Text:\n{rfp_text[:8000]}"
    )
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    yield {"event": "agent_start", "agent": "architect", "status": "Designing solution..."}

    full_response = ""
    async for chunk in call_llm_streaming(system_prompt, user_content):
        full_response += chunk
        yield {"event": "agent_stream", "agent": "architect", "chunk": chunk}

    try:
        parsed = _extract_json(full_response)

        # Emit clean human-readable insights
        for insight in _build_insights(parsed):
            yield {"event": "agent_insight", "agent": "architect", "text": insight}

        yield {"event": "agent_done", "agent": "architect", "status": "Architecture complete", "result": parsed}
    except Exception:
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
        parts = []
        for key in ["frontend", "backend", "database", "infrastructure"]:
            val = tech.get(key, "")
            if val and key != "reasoning":
                parts.append(val)
        if parts:
            insights.append(f"Tech stack: {' · '.join(parts)}")
        reasoning = tech.get("reasoning", "")
        if reasoning:
            insights.append(f"Rationale: {reasoning[:200]}")

    modules = parsed.get("modules", [])
    if modules:
        total_features = sum(len(m.get("features", [])) for m in modules)
        module_names = [m.get("name", "") for m in modules[:6]]
        insights.append(f"Designed {len(modules)} modules with {total_features} features")
        if module_names:
            insights.append(f"Modules: {', '.join(module_names)}")

    proto = parsed.get("prototype_mapping", [])
    if proto:
        screens = list({p.get("screen_template", "") for p in proto if p.get("screen_template")})
        insights.append(f"Mapped {len(proto)} prototype screens: {', '.join(s.replace('_', ' ').title() for s in screens[:6])}")

    notes = parsed.get("architecture_notes", "")
    if notes:
        insights.append(notes[:250])

    return insights


def _extract_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines)
    return json.loads(text)
