# Prototype mapper service
# Maps RFP modules to screen templates and validates template IDs

VALID_TEMPLATES = {
    # Core / Auth
    "splash_screen",
    "login_screen",
    "signup_form",
    "onboarding_steps",
    # Home / Dashboard
    "home_dashboard",
    "admin_dashboard",
    # Discovery
    "search_filter_list",
    "map_view",
    # Detail / Profile
    "detail_profile",
    "product_detail",
    # Transactions
    "booking_flow",
    "payment_screen",
    "cart_checkout",
    # Communication
    "chat_thread",
    "notification_center",
    "video_call",
    # Forms / Data
    "form_wizard",
    "timeline_feed",
    "analytics_chart",
    # Media / Settings
    "media_gallery",
    "settings_screen",
    "profile_edit",
}

# Keyword fallback: if the LLM returns an unknown template, try to map it
_FALLBACK_MAP = {
    "signup": "signup_form",
    "register": "signup_form",
    "onboarding": "onboarding_steps",
    "welcome": "onboarding_steps",
    "dashboard": "home_dashboard",
    "admin": "admin_dashboard",
    "search": "search_filter_list",
    "map": "map_view",
    "profile": "detail_profile",
    "product": "product_detail",
    "booking": "booking_flow",
    "payment": "payment_screen",
    "cart": "cart_checkout",
    "checkout": "cart_checkout",
    "chat": "chat_thread",
    "message": "chat_thread",
    "notification": "notification_center",
    "video": "video_call",
    "form": "form_wizard",
    "timeline": "timeline_feed",
    "analytics": "analytics_chart",
    "gallery": "media_gallery",
    "settings": "settings_screen",
    "edit_profile": "profile_edit",
}


def validate_template(template_id: str) -> str | None:
    """Return a valid template ID, or None if unrecognizable."""
    if template_id in VALID_TEMPLATES:
        return template_id

    # Try fallback keyword matching
    lower = template_id.lower().replace("-", "_")
    if lower in VALID_TEMPLATES:
        return lower
    for keyword, valid_id in _FALLBACK_MAP.items():
        if keyword in lower:
            return valid_id

    return None


def validate_prototype_mapping(mapping: list[dict]) -> list[dict]:
    """Validate and fix a prototype mapping from the LLM.

    Filters out entries with unrecognizable templates, and corrects
    minor variations (e.g. 'signup' -> 'signup_form').
    """
    validated = []
    for entry in mapping:
        template = entry.get("screen_template", "")
        valid = validate_template(template)
        if valid:
            validated.append({**entry, "screen_template": valid})
    return validated


async def map_modules_to_screens(modules: list[dict]) -> dict:
    """Map analyzed modules to prototype screen templates and props.

    Uses the module names and feature names to infer appropriate templates.
    This is a fallback when the LLM doesn't provide prototype_mapping directly.
    """
    from api.services.dependency_engine import _FEATURE_SCREEN_MAP

    screens = []
    seen_templates: set[str] = set()

    # Always start with splash
    screens.append({
        "id": "splash",
        "template": "splash_screen",
        "props": {},
    })
    seen_templates.add("splash_screen")

    for mod in modules:
        mod_name = mod.get("name", mod.get("module_name", "")).lower()
        features = mod.get("features", [])

        # Check module name
        for keyword, tmpl in _FEATURE_SCREEN_MAP.items():
            if keyword in mod_name and tmpl not in seen_templates:
                seen_templates.add(tmpl)
                screens.append({
                    "id": f"screen-{tmpl}",
                    "template": tmpl,
                    "props": {"title": mod.get("name", mod.get("module_name", ""))},
                })
                break

        # Check feature names
        for feat in features:
            feat_name = feat.get("name", "").lower()
            for keyword, tmpl in _FEATURE_SCREEN_MAP.items():
                if keyword in feat_name and tmpl not in seen_templates:
                    seen_templates.add(tmpl)
                    screens.append({
                        "id": f"screen-{tmpl}",
                        "template": tmpl,
                        "props": {"title": feat.get("name", "")},
                        "feature_id": feat.get("id", feat.get("feature_id")),
                    })
                    break

    return {
        "screens": screens,
        "navigation": {"type": "bottom_tabs"},
        "theme": {"primaryColor": "#3b82f6"},
    }
