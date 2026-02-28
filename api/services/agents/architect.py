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
        display = parsed.get("display", {})

        # Emit display blocks
        for point in display.get("points", []):
            yield {
                "event": "agent_point",
                "agent": "architect",
                "data": point,
            }

        for risk in display.get("risks", []):
            yield {
                "event": "agent_risk",
                "agent": "architect",
                "data": risk,
            }

        for note in display.get("good_to_know", []):
            yield {
                "event": "agent_note",
                "agent": "architect",
                "data": note,
            }
        # Backward compat for old cached LLM responses
        if not display.get("good_to_know") and display.get("missing"):
            for item in display["missing"]:
                yield {
                    "event": "agent_note",
                    "agent": "architect",
                    "data": {
                        "id": item.get("id", ""),
                        "note": item.get("question", ""),
                        "context": item.get("context", ""),
                    },
                }

        confidence = display.get("confidence", 0.75)
        yield {
            "event": "agent_done",
            "agent": "architect",
            "status": "Architecture complete",
            "data": {"confidence": confidence},
            "result": parsed,
        }
    except Exception:
        yield {
            "event": "agent_point",
            "agent": "architect",
            "data": {"text": "Completed architecture design (unstructured output)", "page_ref": None},
        }
        yield {
            "event": "agent_done",
            "agent": "architect",
            "status": "Architecture complete (raw)",
            "data": {"confidence": 0.5},
            "result": {"raw": full_response},
        }
