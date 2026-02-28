import logging
from typing import AsyncGenerator

from config import PROMPTS_DIR
from services.agents._llm import call_llm_streaming, extract_json

logger = logging.getLogger(__name__)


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
        display = parsed.get("display", {})

        # Emit display blocks
        for point in display.get("points", []):
            yield {
                "event": "agent_point",
                "agent": "analyst",
                "data": point,
            }

        for risk in display.get("risks", []):
            yield {
                "event": "agent_risk",
                "agent": "analyst",
                "data": risk,
            }

        for note in display.get("good_to_know", []):
            yield {
                "event": "agent_note",
                "agent": "analyst",
                "data": note,
            }
        # Backward compat for old cached LLM responses
        if not display.get("good_to_know") and display.get("missing"):
            for item in display["missing"]:
                yield {
                    "event": "agent_note",
                    "agent": "analyst",
                    "data": {
                        "id": item.get("id", ""),
                        "note": item.get("question", ""),
                        "context": item.get("context", ""),
                    },
                }

        confidence = display.get("confidence", 0.75)
        yield {
            "event": "agent_done",
            "agent": "analyst",
            "status": "Analysis complete",
            "data": {"confidence": confidence},
            "result": parsed,
        }
    except Exception as exc:
        logger.warning(
            "Analyst JSON parsing failed: %s | Response length: %d chars | Tail: %s",
            exc,
            len(full_response),
            full_response[-300:] if full_response else "(empty)",
        )
        # Build a minimal structured result from whatever we can extract
        fallback_result = _build_fallback_result(full_response)
        display = fallback_result.get("display", {})

        for point in display.get("points", []):
            yield {"event": "agent_point", "agent": "analyst", "data": point}
        for risk in display.get("risks", []):
            yield {"event": "agent_risk", "agent": "analyst", "data": risk}

        confidence = display.get("confidence", 0.5)
        yield {
            "event": "agent_done",
            "agent": "analyst",
            "status": "Analysis complete" if fallback_result.get("requirements") else "Analysis complete (raw)",
            "data": {"confidence": confidence},
            "result": fallback_result,
        }


def _build_fallback_result(raw_text: str) -> dict:
    """Extract whatever structured data we can from the raw analyst response.

    Even when the full JSON is unparseable (truncated, malformed), individual
    sections may still be useful. We also mine the text for summary-like
    sentences to populate display points.
    """
    import re, json

    result: dict = {"raw": raw_text, "display": {"points": [], "risks": [], "confidence": 0.5}}

    # Try to find a summary string
    m = re.search(r'"summary"\s*:\s*"((?:[^"\\]|\\.)*)"', raw_text)
    if m:
        result["summary"] = m.group(1)

    # Try to extract the requirements array
    m = re.search(r'"requirements"\s*:\s*(\[[\s\S]*?\])\s*[,}]', raw_text)
    if m:
        try:
            result["requirements"] = json.loads(m.group(1))
            result["display"]["points"].append(
                {"text": f"Extracted {len(result['requirements'])} requirements", "page_ref": None}
            )
            result["display"]["confidence"] = 0.65
        except (json.JSONDecodeError, ValueError):
            pass

    # Try to extract compliance_needs
    m = re.search(r'"compliance_needs"\s*:\s*(\[[\s\S]*?\])\s*[,}]', raw_text)
    if m:
        try:
            result["compliance_needs"] = json.loads(m.group(1))
            standards = [c.get("standard", "") for c in result["compliance_needs"] if c.get("standard")]
            if standards:
                result["display"]["points"].append(
                    {"text": f"Compliance needs: {', '.join(standards)}", "page_ref": None}
                )
        except (json.JSONDecodeError, ValueError):
            pass

    # Try to extract risks
    m = re.search(r'"risks"\s*:\s*(\[[\s\S]*?\])\s*[,}]', raw_text)
    if m:
        try:
            risks = json.loads(m.group(1))
            result["risks"] = risks
            for r in risks[:3]:
                severity = r.get("severity", "medium")
                text = r.get("description", r.get("text", ""))
                if text:
                    result["display"]["risks"].append(
                        {"id": r.get("id", ""), "severity": severity, "text": text, "page_ref": r.get("page")}
                    )
        except (json.JSONDecodeError, ValueError):
            pass

    if not result["display"]["points"]:
        result["display"]["points"].append(
            {"text": "Completed analysis (unstructured output)", "page_ref": None}
        )

    return result
