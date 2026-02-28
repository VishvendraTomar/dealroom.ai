"""Feature dependency engine — builds the feature tree and calculates totals."""

from __future__ import annotations

from services.knowledge_loader import (
    find_module_by_name,
    get_cascade_impact,
    get_feature_impact,
    get_screen_patterns,
)
from services.validation_layer import validate_toggle
from services.calculation_engine import calculate_module_cost, determine_team_size, calculate_timeline


def build_feature_tree(
    modules: list[dict],
    strategy: dict,
    feature_estimates: list[dict],
    impact_notes: list[dict],
) -> list[dict]:
    """Merge modules, costs, toggle state, and impact notes into a feature tree.

    Returns a list of module dicts, each containing features with:
      - cost info (hours_frontend, hours_backend)
      - enabled (bool, based on strategy's features_included)
      - locked (bool, True for "must" priority features)
      - impact_if_removed / impact_if_added
    """
    features_included = set(strategy.get("features_included", []))

    # Build lookup: feature_id -> estimate row
    estimate_lookup: dict[str, dict] = {}
    for mod_est in feature_estimates:
        for feat in mod_est.get("features", []):
            fid = feat.get("feature_id", "")
            if fid:
                estimate_lookup[fid] = feat

    # Build lookup: feature_id -> impact notes
    impact_lookup: dict[str, dict] = {}
    for note in impact_notes:
        fid = note.get("feature_id", "")
        if fid:
            impact_lookup[fid] = note

    tree: list[dict] = []

    for mod in modules:
        mod_name = mod.get("name", mod.get("module_name", "Unknown"))
        mod_id = mod.get("module_id", mod.get("id", mod_name))
        features_out: list[dict] = []

        for feat in mod.get("features", []):
            fid = feat.get("feature_id", feat.get("id", ""))
            est = estimate_lookup.get(fid, {})
            impact = impact_lookup.get(fid, {})
            priority = est.get("priority", feat.get("priority", "could"))
            is_must = priority == "must"

            features_out.append({
                "feature_id": fid,
                "name": feat.get("name", ""),
                "priority": priority,
                "hours_frontend": est.get("hours_frontend", 0),
                "hours_backend": est.get("hours_backend", 0),
                "enabled": fid in features_included if features_included else is_must,
                "locked": is_must,
                "impact_if_removed": impact.get("impact_if_removed", ""),
                "impact_if_added": impact.get("impact_if_added", ""),
            })

        tree.append({
            "module_id": mod_id,
            "module_name": mod_name,
            "features": features_out,
        })

    return tree


def calculate_totals(feature_tree: list[dict], base_strategy: dict) -> dict:
    """Sum enabled feature costs and apply role-based timeline overheads via calculation engine.

    Returns: {total_cost, timeline_weeks, team_size, dev_hours, total_hours, cost_breakdown}
    The cost_breakdown contains dollar amounts (not hours) for each cost category.
    """
    total_fe_hours = 0
    total_be_hours = 0

    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("enabled"):
                total_fe_hours += feat.get("hours_frontend", 0)
                total_be_hours += feat.get("hours_backend", 0)

    dev_hours = total_fe_hours + total_be_hours

    # Determine strategy name from base_strategy dict
    strategy_name = base_strategy.get("name", "balanced").lower()
    if strategy_name not in ("conservative", "balanced", "aggressive"):
        strategy_name = "balanced"

    # Use the calculation engine with role-based timeline model
    team_size = determine_team_size(dev_hours)
    cost_result = calculate_module_cost(dev_hours, team_size, strategy_name)
    timeline_result = calculate_timeline(cost_result["total_hours"], team_size)

    return {
        "total_cost": cost_result["cost"],
        "timeline_weeks": timeline_result["weeks"],
        "team_size": timeline_result["team"]["size"],
        "dev_hours": dev_hours,
        "total_hours": cost_result["total_hours"],
        "cost_breakdown": cost_result["cost_breakdown"],
    }


def _build_screen_map() -> dict[str, str]:
    """Build keyword → screen template mapping from knowledge base + fallbacks."""
    # Try knowledge base first
    try:
        patterns = get_screen_patterns()
        mapping = patterns.get("module_to_template_mapping", {})
        # Build keyword → template from knowledge base
        kw_map: dict[str, str] = {}
        for module_name, templates in mapping.items():
            if not templates:
                continue
            # Use first template as primary for this module
            primary = templates[0]
            for word in module_name.lower().split("/"):
                word = word.strip()
                if word:
                    kw_map[word] = primary
        return kw_map
    except Exception:
        pass

    # Fallback hardcoded map
    return {
        "login": "login_screen",
        "sign up": "login_screen",
        "registration": "login_screen",
        "auth": "login_screen",
        "home": "home_dashboard",
        "dashboard": "home_dashboard",
        "search": "search_filter_list",
        "filter": "search_filter_list",
        "booking": "booking_flow",
        "appointment": "booking_flow",
        "schedule": "booking_flow",
        "payment": "payment_screen",
        "checkout": "payment_screen",
        "profile": "profile_edit",
        "chat": "chat_thread",
        "message": "chat_thread",
    }


def build_prototype_screens(feature_tree: list[dict]) -> list[dict]:
    """Build prototype screen configs from the feature tree.

    Maps enabled features to screen templates using knowledge base patterns.
    Each screen includes the feature_id so the frontend can show/hide screens on toggle.
    """
    screen_map = _build_screen_map()
    screens: list[dict] = []
    seen_templates: set[str] = set()

    # Always include splash
    screens.append({"id": "splash", "template": "splash_screen", "feature_id": None})

    for mod in feature_tree:
        # Try module-level mapping from knowledge base
        mod_name = mod.get("module_name", "").lower()
        try:
            patterns = get_screen_patterns()
            module_templates = patterns.get("module_to_template_mapping", {})
            for kb_mod, templates in module_templates.items():
                if kb_mod.lower() == mod_name and templates:
                    for tmpl in templates:
                        if tmpl not in seen_templates:
                            seen_templates.add(tmpl)
                            # Find first enabled feature in this module for the feature_id
                            first_feat = next(
                                (f for f in mod.get("features", []) if f.get("enabled")),
                                mod.get("features", [{}])[0] if mod.get("features") else {},
                            )
                            screens.append({
                                "id": f"screen-{first_feat.get('feature_id', mod_name)}",
                                "template": tmpl,
                                "feature_id": first_feat.get("feature_id"),
                                "enabled": first_feat.get("enabled", True),
                            })
        except Exception:
            pass

        # Fallback: keyword matching on features
        for feat in mod.get("features", []):
            name_lower = feat.get("name", "").lower()
            template = None
            for keyword, tmpl in screen_map.items():
                if keyword in name_lower:
                    template = tmpl
                    break

            if template and template not in seen_templates:
                seen_templates.add(template)
                screens.append({
                    "id": f"screen-{feat.get('feature_id', '')}",
                    "template": template,
                    "feature_id": feat.get("feature_id"),
                    "enabled": feat.get("enabled", True),
                })

    return screens


async def toggle_feature(feature_id: str, enabled: bool, current_state: dict) -> dict:
    """Toggle a feature and cascade changes through dependencies.

    Uses knowledge-base validation to check toggle rules and cascade impacts.
    """
    feature_tree = current_state.get("feature_tree", [])
    strategy = current_state.get("strategy", {})

    # Find the target feature and its module
    target_module_name = None
    target_feature = None
    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("feature_id") == feature_id:
                target_module_name = mod.get("module_name", "")
                target_feature = feat
                break

    # Check toggle validation from knowledge base
    impact_note = ""
    cascade_disabled = []
    if target_module_name:
        enabled_modules = _get_enabled_module_names(feature_tree)
        validation = validate_toggle(target_module_name, enabled, enabled_modules)
        if not validation["allowed"]:
            return {
                "feature_tree": feature_tree,
                "totals": calculate_totals(feature_tree, strategy),
                "prototype_screens": build_prototype_screens(feature_tree),
                "error": validation["reason"],
            }
        cascade_disabled = validation.get("cascade_disable", [])

        # Get impact note from knowledge base
        cascade_impact = get_cascade_impact(target_module_name)
        if cascade_impact and not enabled:
            impact_note = cascade_impact.get("business_impact", "")

    # Apply the toggle
    if target_feature and not target_feature.get("locked"):
        target_feature["enabled"] = enabled

    # Apply cascade disables
    if not enabled and cascade_disabled:
        for mod in feature_tree:
            if mod.get("module_name", "") in cascade_disabled:
                for feat in mod.get("features", []):
                    feat["enabled"] = False

    totals = calculate_totals(feature_tree, strategy)
    prototype_screens = build_prototype_screens(feature_tree)

    result = {
        "feature_tree": feature_tree,
        "totals": totals,
        "prototype_screens": prototype_screens,
    }
    if impact_note:
        result["impact_note"] = impact_note
    if cascade_disabled:
        result["cascade_disabled"] = cascade_disabled

    return result


def _get_enabled_module_names(feature_tree: list[dict]) -> list[str]:
    """Get names of modules that have at least one enabled feature."""
    enabled = []
    for mod in feature_tree:
        has_enabled = any(f.get("enabled") for f in mod.get("features", []))
        if has_enabled:
            enabled.append(mod.get("module_name", ""))
    return enabled
