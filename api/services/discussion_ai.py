import logging

from services.agents._llm import call_llm

logger = logging.getLogger(__name__)


async def respond_to_question(message: str, proposal_context: dict) -> str:
    """Respond to a client question in context of the full proposal."""

    strategy = proposal_context.get("strategy", {})
    totals = proposal_context.get("totals", {})
    client_name = proposal_context.get("client_name", "the client")
    feature_tree = proposal_context.get("feature_tree", [])

    # Summarize modules and features concisely
    modules_summary = []
    for mod in feature_tree:
        features = []
        for feat in mod.get("features", []):
            status = "enabled" if feat.get("enabled") else "disabled"
            features.append(f"  - {feat.get('name', '?')} ({status}, {feat.get('priority', '?')})")
        modules_summary.append(
            f"Module: {mod.get('module_name', '?')}\n" + "\n".join(features)
        )

    context_text = (
        f"Client: {client_name}\n"
        f"Strategy: {strategy.get('name', 'N/A')}\n"
        f"Total Cost: ${totals.get('total_cost', 0):,}\n"
        f"Timeline: {totals.get('timeline_weeks', 0)} weeks\n"
        f"Team Size: {totals.get('team_size', 0)}\n"
        f"Dev Hours: {totals.get('dev_hours', 0)}\n\n"
        f"Modules & Features:\n" + "\n\n".join(modules_summary)
    )

    system_prompt = (
        "You are an AI assistant embedded in an interactive software proposal. "
        "You help clients understand the proposal, answer technical and business "
        "questions, and explain trade-offs. Be concise (2-4 sentences), helpful, "
        "and specific to the proposal context below. If a question is about changing "
        "technology (e.g., 'Can we use X instead of Y?'), explain the impact on "
        "cost, timeline, and technical considerations.\n\n"
        f"PROPOSAL CONTEXT:\n{context_text}"
    )

    try:
        response = await call_llm(system_prompt, message)
        return response.strip()
    except Exception as exc:
        logger.warning("Discussion AI response failed: %s", exc)
        return (
            "I apologize, but I'm unable to process your question right now. "
            "Please try again in a moment."
        )
