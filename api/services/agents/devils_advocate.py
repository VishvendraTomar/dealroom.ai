import json
import logging
from typing import AsyncGenerator

from config import PROMPTS_DIR, MODEL_FAST
from services.agents._llm import call_llm, extract_json

logger = logging.getLogger(__name__)


def _load_prompt() -> str:
    return (PROMPTS_DIR / "devils_advocate.txt").read_text()


async def run_devils_advocate(
    analyst_result: dict,
    architect_result: dict,
    estimator_result: dict,
) -> AsyncGenerator[dict, None]:
    """Run the Devil's Advocate agent. Stress-tests the proposal by roleplaying as a skeptical client."""

    yield {"event": "agent_start", "agent": "devils_advocate", "status": "Stress-testing proposal..."}

    system_prompt = _load_prompt()

    strategies = estimator_result.get("strategies", {})
    balanced = strategies.get("balanced", {})

    user_content = (
        f"## Proposal Summary\n\n"
        f"**Requirements:** {len(analyst_result.get('requirements', []))} total\n"
        f"**Compliance:** {', '.join(analyst_result.get('compliance_needs', [])) or 'None specified'}\n"
        f"**Known Risks:** {len(analyst_result.get('risks', []))} identified\n\n"
        f"**Tech Stack:** {json.dumps(architect_result.get('tech_stack', {}), indent=2)}\n"
        f"**Modules:** {json.dumps([m.get('name') for m in architect_result.get('modules', [])])}\n"
        f"Risk review notes: {analyst_result.get('review_notes', [])}\n"
        f"**Module Count:** {len(architect_result.get('modules', []))}\n\n"
        f"**Balanced Strategy:**\n"
        f"- Cost: ${balanced.get('total_cost', 'N/A')}\n"
        f"- Timeline: {balanced.get('timeline_weeks', 'N/A')} weeks\n"
        f"- Team: {balanced.get('team_size', 'N/A')} people\n"
        f"- Features included: {balanced.get('features_included', [])}\n\n"
        f"**Conservative cost:** ${strategies.get('conservative', {}).get('total_cost', 'N/A')}\n"
        f"**Aggressive cost:** ${strategies.get('aggressive', {}).get('total_cost', 'N/A')}\n"
    )

    try:
        full_response = await call_llm(system_prompt, user_content, model=MODEL_FAST)
        parsed = _extract_json(full_response)

        objections = parsed.get("objections", [])
        for i, obj in enumerate(objections):
            # Emit the objection
            yield {
                "event": "objection",
                "agent": "devils_advocate",
                "index": i,
                "area": obj.get("area", "general"),
                "question": obj.get("question", ""),
                "vulnerability_score": obj.get("vulnerability_score", 5),
            }

            # Emit the counter-argument
            yield {
                "event": "counter_argument",
                "agent": "devils_advocate",
                "index": i,
                "area": obj.get("area", "general"),
                "response": obj.get("counter_argument", ""),
                "recommendation": obj.get("recommendation", ""),
            }

        yield {
            "event": "agent_done",
            "agent": "devils_advocate",
            "status": "Stress test complete",
            "result": parsed,
        }

    except Exception as e:
        yield {
            "event": "agent_insight",
            "agent": "devils_advocate",
            "text": f"Stress test encountered an issue: {e}",
        }
        yield {
            "event": "agent_done",
            "agent": "devils_advocate",
            "status": "Stress test complete (partial)",
            "result": {"objections": [], "overall_strength": 7.0, "summary": "Could not complete full stress test."},
        }


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response — delegates to robust extract_json."""
    return extract_json(text)
