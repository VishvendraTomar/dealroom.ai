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

    Returns: {total_cost, timeline_weeks, team_size, dev_hours, cost_breakdown, team_composition}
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

    # Get team composition from strategy, or use defaults based on team size
    team_composition = base_strategy.get("team_composition")
    if not team_composition:
        team_size = base_strategy.get("team_size", 6)
        # Default distribution: ~30% FE, ~40% BE, ~20% QA, ~10% PM
        team_composition = {
            "frontend": round(team_size * 0.3, 1),
            "backend": round(team_size * 0.4, 1),
            "qa": round(team_size * 0.2, 1),
            "pm": round(team_size * 0.1, 1),
        }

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
        "team_composition": team_composition,
    }


# Feature name keywords → screen template mapping
_FEATURE_SCREEN_MAP = {
    # Auth
    "login": "login_screen",
    "sign in": "login_screen",
    "sign up": "signup_form",
    "signup": "signup_form",
    "registration": "signup_form",
    "register": "signup_form",
    "auth": "login_screen",
    "onboarding": "onboarding_steps",
    # Home / Dashboard
    "home": "home_dashboard",
    "dashboard": "admin_dashboard",
    "admin": "admin_dashboard",
    "overview": "home_dashboard",
    # Discovery
    "search": "search_filter_list",
    "filter": "search_filter_list",
    "discover": "search_filter_list",
    "browse": "search_filter_list",
    "map": "map_view",
    "location": "map_view",
    "nearby": "map_view",
    "gps": "map_view",
    # Detail / Profile
    "profile": "detail_profile",
    "detail": "detail_profile",
    "provider": "detail_profile",
    "listing": "detail_profile",
    "product": "product_detail",
    "item detail": "product_detail",
    "catalog": "product_detail",
    # Transactions
    "booking": "booking_flow",
    "appointment": "booking_flow",
    "schedule": "booking_flow",
    "calendar": "booking_flow",
    "reservation": "booking_flow",
    "payment": "payment_screen",
    "billing": "payment_screen",
    "stripe": "payment_screen",
    "cart": "cart_checkout",
    "checkout": "cart_checkout",
    "order": "cart_checkout",
    "shopping": "cart_checkout",
    # Communication
    "chat": "chat_thread",
    "message": "chat_thread",
    "inbox": "chat_thread",
    "conversation": "chat_thread",
    "notification": "notification_center",
    "alert": "notification_center",
    "video call": "video_call",
    "telehealth": "video_call",
    "telemedicine": "video_call",
    "video conference": "video_call",
    # Forms / Data
    "form": "form_wizard",
    "intake": "form_wizard",
    "questionnaire": "form_wizard",
    "survey": "form_wizard",
    "kyc": "form_wizard",
    "application": "form_wizard",
    "timeline": "timeline_feed",
    "history": "timeline_feed",
    "activity log": "timeline_feed",
    "audit": "timeline_feed",
    "analytics": "analytics_chart",
    "report": "analytics_chart",
    "statistics": "analytics_chart",
    "metrics": "analytics_chart",
    # Media / Settings
    "gallery": "media_gallery",
    "media": "media_gallery",
    "photo": "media_gallery",
    "upload": "media_gallery",
    "setting": "settings_screen",
    "preference": "settings_screen",
    "configuration": "settings_screen",
    "edit profile": "profile_edit",
    "account": "profile_edit",
}


def build_prototype_screens(feature_tree: list[dict]) -> list[dict]:
    """Build prototype screen configs from the feature tree.

    Maps enabled features to screen templates. Each screen includes
    the feature_id so the frontend can show/hide screens on toggle.
    """
    screens: list[dict] = []
    seen_templates: set[str] = set()

    # Always include splash
    screens.append({"id": "splash", "template": "splash_screen", "feature_id": None})

    for mod in feature_tree:
        for feat in mod.get("features", []):
            name_lower = feat.get("name", "").lower()
            template = None
            for keyword, tmpl in _FEATURE_SCREEN_MAP.items():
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
    """Toggle a feature and cascade changes through dependencies."""
    feature_tree = current_state.get("feature_tree", [])
    strategy = current_state.get("strategy", {})

    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("feature_id") == feature_id and not feat.get("locked"):
                feat["enabled"] = enabled

    totals = calculate_totals(feature_tree, strategy)
    prototype_screens = build_prototype_screens(feature_tree)

    return {
        "feature_tree": feature_tree,
        "totals": totals,
        "prototype_screens": prototype_screens,
    }
