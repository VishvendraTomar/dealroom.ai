import json
from typing import AsyncGenerator

from config import PROMPTS_DIR, MODEL_FAST
from services.agents._llm import call_llm_streaming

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
                yield {"event": "agent_insight", "agent": "estimator", "text": _PROGRESS_HINTS[hint_idx][1]}
                hint_idx += 1
    except Exception as e:
        yield {"event": "agent_insight", "agent": "estimator", "text": f"Estimation encountered an issue: {e}"}
        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete (partial)", "result": {"raw": full_response}}
        return

    try:
        parsed = _extract_json(full_response)

        # Emit confidence update
        scores = parsed.get("confidence_scores", {})
        if scores:
            yield {"event": "confidence_update", "scores": scores}

        # Emit clean human-readable insights
        for insight in _build_insights(parsed):
            yield {"event": "agent_insight", "agent": "estimator", "text": insight}

        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete", "result": parsed}
    except Exception:
        yield {
            "event": "agent_insight",
            "agent": "estimator",
            "text": "Completed cost estimation (unstructured output)",
        }
        yield {"event": "agent_done", "agent": "estimator", "status": "Estimates complete (raw)", "result": {"raw": full_response}}


def _build_insights(parsed: dict) -> list[str]:
    """Extract human-readable insights from parsed estimator output."""
    insights = []

    estimates = parsed.get("feature_estimates", [])
    if estimates:
        total_hours = sum(m.get("subtotal_hours", 0) for m in estimates)
        insights.append(f"Estimated {total_hours:,} total development hours across {len(estimates)} modules")

    strategies = parsed.get("strategies", {})
    for key in ["conservative", "balanced", "aggressive"]:
        s = strategies.get(key, {})
        if s:
            cost = s.get("total_cost", 0)
            weeks = s.get("timeline_weeks", "?")
            team = s.get("team_size", "?")
            cost_str = f"${cost:,.0f}" if isinstance(cost, (int, float)) else str(cost)
            label = {"conservative": "Conservative", "balanced": "Balanced", "aggressive": "Aggressive"}[key]
            insights.append(f"{label}: {cost_str} · {weeks} weeks · {team}-person team")

    scores = parsed.get("confidence_scores", {})
    overall = scores.get("overall", 0)
    if overall:
        pct = round(overall * 100)
        insights.append(f"Overall confidence: {pct}%")

    return insights


def _extract_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines)
    return json.loads(text)
