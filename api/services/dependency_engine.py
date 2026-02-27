"""Feature dependency engine — builds the feature tree and calculates totals."""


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
    """Sum enabled feature costs and apply overheads.

    Returns: {total_cost, timeline_weeks, team_size, dev_hours, cost_breakdown}
    """
    total_fe_hours = 0
    total_be_hours = 0

    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("enabled"):
                total_fe_hours += feat.get("hours_frontend", 0)
                total_be_hours += feat.get("hours_backend", 0)

    dev_hours = total_fe_hours + total_be_hours
    fe_cost = total_fe_hours * 80
    be_cost = total_be_hours * 90
    dev_cost = fe_cost + be_cost
    qa_cost = dev_cost * 0.20
    subtotal = dev_cost + qa_cost
    pm_cost = subtotal * 0.15
    pre_buffer = subtotal + pm_cost
    buffer = pre_buffer * 0.10
    total_cost = round(pre_buffer + buffer)

    return {
        "total_cost": total_cost,
        "timeline_weeks": base_strategy.get("timeline_weeks", 16),
        "team_size": base_strategy.get("team_size", 6),
        "dev_hours": dev_hours,
        "cost_breakdown": {
            "frontend": fe_cost,
            "backend": be_cost,
            "qa": round(qa_cost),
            "pm": round(pm_cost),
            "buffer": round(buffer),
        },
    }


async def toggle_feature(feature_id: str, enabled: bool, current_state: dict) -> dict:
    """Toggle a feature and cascade changes through dependencies."""
    feature_tree = current_state.get("feature_tree", [])
    strategy = current_state.get("strategy", {})

    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("feature_id") == feature_id and not feat.get("locked"):
                feat["enabled"] = enabled

    totals = calculate_totals(feature_tree, strategy)

    return {
        "feature_tree": feature_tree,
        "totals": totals,
    }
