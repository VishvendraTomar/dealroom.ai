import json
from typing import AsyncGenerator

from config import PROMPTS_DIR, MODEL_FAST
from services.agents._llm import call_llm_streaming, extract_json

# Progress hints emitted at token thresholds so the UI shows activity
_PROGRESS_HINTS = [
    (200, "Analyzing module costs..."),
    (600, "Calculating team allocations..."),
    (1000, "Building strategy options..."),
    (1500, "Finalizing confidence scores..."),
]


def _load_prompt() -> str:
    return (PROMPTS_DIR / "estimator.txt").read_text()


async def run_estimator(
    rfp_text: str,
    analyst_result: dict,
    architect_result: dict,
    interventions: list[dict] | None = None,
) -> AsyncGenerator[dict, None]:
    """Run The Estimator agent. Yields SSE-compatible event dicts."""

    system_prompt = _load_prompt()

    user_content = (
        f"Modules:\n{json.dumps(architect_result.get('modules', []), indent=2)}\n\n"
        f"Tech Stack:\n{json.dumps(architect_result.get('tech_stack', {}), indent=2)}\n\n"
        f"Requirements count: {len(analyst_result.get('requirements', []))}\n"
        f"Compliance needs: {analyst_result.get('compliance_needs', [])}\n\n"
        f"RFP Summary:\n{analyst_result.get('summary', '')}"
    )
    if interventions:
        constraints = "\n".join(f"- {i['value']}" for i in interventions)
        user_content += f"\n\nUser constraints to consider:\n{constraints}"

    yield {"event": "agent_start", "agent": "estimator", "status": "Calculating estimates..."}

    full_response = ""
    char_count = 0
    hint_idx = 0
    try:
        async for chunk in call_llm_streaming(system_prompt, user_content, model=MODEL_FAST):
            full_response += chunk
            char_count += len(chunk)
            yield {"event": "agent_stream", "agent": "estimator", "chunk": chunk}

            # Emit progress hints at character thresholds
            while hint_idx < len(_PROGRESS_HINTS) and char_count >= _PROGRESS_HINTS[hint_idx][0]:
                yield {"event": "agent_progress", "agent": "estimator", "text": _PROGRESS_HINTS[hint_idx][1]}
                hint_idx += 1
    except Exception as e:
        yield {
            "event": "agent_point",
            "agent": "estimator",
            "data": {"text": f"Estimation encountered an issue: {e}", "page_ref": None},
        }
        yield {
            "event": "agent_done",
            "agent": "estimator",
            "status": "Estimates complete (partial)",
            "data": {"confidence": 0.3},
            "result": {"raw": full_response},
        }
        return

    try:
        parsed = extract_json(full_response)
        display = parsed.get("display", {})

        # Emit display blocks
        for point in display.get("points", []):
            yield {
                "event": "agent_point",
                "agent": "estimator",
                "data": point,
            }

        for risk in display.get("risks", []):
            yield {
                "event": "agent_risk",
                "agent": "estimator",
                "data": risk,
            }

        for note in display.get("good_to_know", []):
            yield {
                "event": "agent_note",
                "agent": "estimator",
                "data": note,
            }
        # Backward compat for old cached LLM responses
        if not display.get("good_to_know") and display.get("missing"):
            for item in display["missing"]:
                yield {
                    "event": "agent_note",
                    "agent": "estimator",
                    "data": {
                        "id": item.get("id", ""),
                        "note": item.get("question", ""),
                        "context": item.get("context", ""),
                    },
                }

        # Emit confidence update (for overall progress tracking)
        scores = parsed.get("confidence_scores", {})
        if scores:
            yield {"event": "confidence_update", "scores": scores}

        confidence = display.get("confidence", scores.get("overall", 0.75))
        yield {
            "event": "agent_done",
            "agent": "estimator",
            "status": "Estimates complete",
            "data": {"confidence": confidence},
            "result": parsed,
        }
    except Exception:
        yield {
            "event": "agent_point",
            "agent": "estimator",
            "data": {"text": "Completed cost estimation (unstructured output)", "page_ref": None},
        }
        yield {
            "event": "agent_done",
            "agent": "estimator",
            "status": "Estimates complete (raw)",
            "data": {"confidence": 0.5},
            "result": {"raw": full_response},
        }
