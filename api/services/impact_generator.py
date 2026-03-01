import json
import logging

from services.agents._llm import call_llm

logger = logging.getLogger(__name__)


async def generate_impact_notes(modules: list[dict]) -> list[dict]:
    """Generate business impact notes for each toggleable feature via LLM."""

    # Collect all features across modules
    features = []
    for mod in modules:
        for feat in mod.get("features", []):
            features.append({
                "feature_id": feat.get("feature_id", ""),
                "feature_name": feat.get("name", ""),
                "module_name": mod.get("name", mod.get("module_name", "")),
            })

    if not features:
        return []

    system_prompt = (
        "You are a presales business analyst. For each feature, write a concise "
        "business impact note explaining what happens if the feature is REMOVED "
        "and what value it ADDS. Use specific language with estimated percentages "
        "where appropriate. Be concise (1-2 sentences each).\n\n"
        "Output ONLY valid JSON — an array of objects with: "
        "feature_id, feature_name, impact_if_removed, impact_if_added."
    )

    user_content = json.dumps(features, indent=2)

    try:
        raw = await call_llm(system_prompt, user_content)
        # Strip markdown fences if present
        text = raw.strip()
        if text.startswith("```"):
            lines = text.split("\n")
            lines = [l for l in lines if not l.strip().startswith("```")]
            text = "\n".join(lines)
        return json.loads(text)
    except Exception as exc:
        logger.warning("Impact note generation failed: %s", exc)
        # Graceful fallback — empty impact notes
        return []
