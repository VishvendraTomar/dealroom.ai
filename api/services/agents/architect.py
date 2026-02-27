import json
from typing import AsyncGenerator

from config import PROMPTS_DIR
from services.agents._llm import call_llm_streaming, extract_json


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
        parsed = extract_json(full_response)

        # Emit single consolidated insight block
        insight_text = _build_insights(parsed)
        yield {"event": "agent_insight", "agent": "architect", "text": insight_text}

        yield {"event": "agent_done", "agent": "architect", "status": "Architecture complete", "result": parsed}
    except Exception:
        yield {
            "event": "agent_insight",
            "agent": "architect",
            "text": "Completed architecture design (unstructured output)",
        }
        yield {"event": "agent_done", "agent": "architect", "status": "Architecture complete (raw)", "result": {"raw": full_response}}


def _build_insights(parsed: dict) -> str:
    """Build a single formatted insight block from parsed architect output."""
    bullets = []

    tech = parsed.get("tech_stack", {})
    if tech:
        parts = []
        for key in ["frontend", "backend", "database", "infrastructure"]:
            val = tech.get(key, "")
            if val and key != "reasoning":
                parts.append(val)
        if parts:
            bullets.append(f"Tech stack: {' · '.join(parts)}")
        reasoning = tech.get("reasoning", "")
        if reasoning:
            bullets.append(f"Rationale: {reasoning[:200]}")

    modules = parsed.get("modules", [])
    if modules:
        total_features = sum(len(m.get("features", [])) for m in modules)
        module_names = [m.get("name", "") for m in modules[:6]]
        bullets.append(f"Designed {len(modules)} modules with {total_features} features")
        if module_names:
            bullets.append(f"Modules: {', '.join(module_names)}")

    proto = parsed.get("prototype_mapping", [])
    if proto:
        screens = list({p.get("screen_template", "") for p in proto if p.get("screen_template")})
        bullets.append(f"Mapped {len(proto)} prototype screens: {', '.join(s.replace('_', ' ').title() for s in screens[:6])}")

    notes = parsed.get("architecture_notes", "")
    if notes:
        bullets.append(notes[:250])

    lines = ["Solution Architecture"]
    for b in bullets:
        lines.append(f"- {b}")
    return "\n".join(lines)


