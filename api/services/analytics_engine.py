import logging

from services.agents._llm import call_llm, extract_json

logger = logging.getLogger(__name__)


async def generate_insights(proposal_id: str, events: list[dict]) -> dict:
    """Generate AI-powered engagement insights from analytics events."""

    # Summarize events for the LLM
    total_views = sum(1 for e in events if e.get("event_type") == "page_view")
    toggles = [e for e in events if e.get("event_type") == "toggle"]
    discussions = [e for e in events if e.get("event_type") == "discussion"]

    toggle_summary = []
    for t in toggles:
        data = t.get("event_data", {})
        action = "enabled" if data.get("enabled") else "disabled"
        name = data.get("feature_name", data.get("feature_id", "unknown"))
        toggle_summary.append(f"- {action} '{name}'")

    discussion_summary = []
    for d in discussions:
        data = d.get("event_data", {})
        preview = data.get("message_preview", "")
        if preview:
            discussion_summary.append(f"- Asked: \"{preview}\"")

    context = (
        f"Total page views: {total_views}\n"
        f"Total toggles: {len(toggles)}\n"
        f"Total questions asked: {len(discussions)}\n\n"
        f"Toggle history:\n" + ("\n".join(toggle_summary) if toggle_summary else "None") + "\n\n"
        f"Questions asked:\n" + ("\n".join(discussion_summary) if discussion_summary else "None")
    )

    system_prompt = (
        "You are a sales intelligence analyst. Analyze this client's engagement "
        "with their interactive software proposal. Provide actionable sales insights.\n\n"
        "Return a JSON object with exactly this structure:\n"
        "{\n"
        '  "summary": "2-3 sentence executive summary of client behavior",\n'
        '  "key_observations": ["observation 1", "observation 2", ...],\n'
        '  "recommendations": ["recommendation 1", "recommendation 2", ...]\n'
        "}\n\n"
        "Be specific: mention feature names, time patterns, and concrete next steps. "
        "Focus on what matters for the follow-up sales call."
    )

    try:
        raw = await call_llm(system_prompt, context)
        result = extract_json(raw)
        return {
            "summary": result.get("summary", ""),
            "key_observations": result.get("key_observations", []),
            "recommendations": result.get("recommendations", []),
        }
    except Exception as exc:
        logger.warning("Analytics insight generation failed: %s", exc)
        # Build a useful fallback using actual event data
        observations = [
            f"Visited the proposal {total_views} time(s)",
            f"Made {len(toggles)} feature toggle(s)",
            f"Asked {len(discussions)} question(s)",
        ]
        disabled = [t for t in toggles if not t.get("event_data", {}).get("enabled")]
        for d in disabled[:3]:
            name = d["event_data"].get("feature_name", d["event_data"].get("feature_id", ""))
            if name:
                observations.append(f"Disabled '{name}'")
        enabled = [t for t in toggles if t.get("event_data", {}).get("enabled")]
        for e in enabled[:3]:
            name = e["event_data"].get("feature_name", e["event_data"].get("feature_id", ""))
            if name:
                observations.append(f"Enabled '{name}'")

        return {
            "summary": (
                "Client has engaged with the proposal. "
                "Review the toggle history and questions for detailed patterns."
            ),
            "key_observations": observations,
            "recommendations": [
                "Follow up on any disabled features to understand concerns",
                "Address questions raised in the discussion thread",
            ],
        }
