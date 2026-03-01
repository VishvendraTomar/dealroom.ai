"""Feature dependency engine — builds the feature tree and calculates totals."""

from __future__ import annotations

import logging

from services.knowledge_loader import (
    find_module_by_name,
    get_cascade_impact,
    get_screen_patterns,
)

from services.validation_layer import validate_toggle
from services.calculation_engine import calculate_module_cost, determine_team_size, calculate_timeline

logger = logging.getLogger(__name__)


def build_feature_tree(
    modules: list[dict],
    strategy: dict,
    feature_estimates: list[dict],
    impact_notes: list[dict],
    estimator_systems: list[dict] | None = None,
) -> list[dict]:
    """Merge modules, costs, toggle state, and impact notes into a feature tree.

    If ``estimator_systems`` is provided (new system-grouped estimator output),
    the tree is built directly from the estimator's system/module/feature structure.
    This guarantees every feature has proper hours (no name-matching needed).

    Otherwise falls back to the old approach of merging architect modules with
    estimate lookups.

    Returns a list of module dicts, each containing features with:
      - cost info (hours_frontend, hours_backend)
      - enabled (bool, based on strategy's features_included)
      - locked (bool, True for "must" priority features)
      - impact_if_removed / impact_if_added
    """
    features_included = set(strategy.get("features_included", []))

    # Build impact lookup
    impact_lookup: dict[str, dict] = {}
    for note in impact_notes:
        name = note.get("name", note.get("feature_name", note.get("feature_id", ""))).strip().lower()
        if name:
            impact_lookup[name] = note

    # ── New path: build tree from estimator systems ──────────────
    if estimator_systems:
        return _build_tree_from_systems(estimator_systems, features_included, impact_lookup)

    # ── Legacy path: merge architect modules with estimate lookup ──
    estimate_lookup: dict[str, dict] = {}

    # Source 1 (primary): strategy's own validated features list
    for feat in strategy.get("features", []):
        name = feat.get("name", "").strip().lower()
        if name:
            estimate_lookup[name] = feat

    # Source 2 (fallback): old-format feature_estimates grouped by module
    for mod_est in feature_estimates:
        for feat in mod_est.get("features", []):
            name = feat.get("name", feat.get("feature_name", "")).strip().lower()
            if name and name not in estimate_lookup:
                estimate_lookup[name] = feat

    tree: list[dict] = []

    for mod in modules:
        mod_name = mod.get("name", mod.get("module_name", "Unknown"))
        mod_id = mod.get("module_id", mod.get("id", mod_name))
        features_out: list[dict] = []

        for feat in mod.get("features", []):
            feat_name = feat.get("name", "")
            fid = f"{mod_name}-{feat_name}".lower().replace(" ", "-").replace("/", "-")

            name_key = feat_name.strip().lower()
            est = estimate_lookup.get(name_key, {})
            impact = impact_lookup.get(name_key, {})
            priority = est.get("priority", feat.get("priority", "could"))
            is_must = priority in ("must", "must_have")

            enabled = feat_name in features_included if features_included else is_must

            features_out.append({
                "feature_id": fid,
                "name": feat_name,
                "priority": priority,
                "hours_frontend": est.get("hours_frontend", 0),
                "hours_backend": est.get("hours_backend", 0),
                "enabled": enabled,
                "locked": is_must,
                "impact_if_removed": impact.get("impact_if_removed", ""),
                "impact_if_added": impact.get("impact_if_added", ""),
            })

        tree.append({
            "module_id": mod_id,
            "module_name": mod_name,
            "app_id": mod.get("app_id", "main"),
            "app_name": mod.get("app_name", "Main App"),
            "app_type": mod.get("app_type", "mobile"),
            "features": features_out,
        })

    return tree


def _build_tree_from_systems(
    systems: list[dict],
    features_included: set[str],
    impact_lookup: dict[str, dict],
) -> list[dict]:
    """Build feature tree directly from estimator's system-grouped output.

    This guarantees every feature has proper hours because they come directly
    from the estimator (no name-matching against a separate data source).
    """
    tree: list[dict] = []

    for system in systems:
        sys_name = system.get("name", "Unknown System")
        sys_type = system.get("type", "mobile")
        # Create a stable app_id from the system name
        app_id = sys_name.lower().replace(" ", "_").replace("&", "and")

        for module in system.get("modules", []):
            mod_name = module.get("name", "Unknown Module")
            mod_id = f"{app_id}-{mod_name}".lower().replace(" ", "-").replace("/", "-")
            features_out: list[dict] = []

            for feat in module.get("features", []):
                feat_id = feat.get("id", "")
                feat_name = feat.get("name", "")
                if not feat_id:
                    feat_id = f"{mod_id}-{feat_name}".lower().replace(" ", "-").replace("/", "-")

                priority = feat.get("priority", "could_have")
                is_must = priority in ("must", "must_have")

                # Determine enabled state from features_included or in_balanced flag
                if features_included:
                    enabled = feat_id in features_included or feat_name in features_included
                else:
                    # Default: use in_balanced flag, fall back to must_have
                    enabled = feat.get("in_balanced", is_must)

                name_key = feat_name.strip().lower()
                impact = impact_lookup.get(name_key, {})

                features_out.append({
                    "feature_id": feat_id,
                    "name": feat_name,
                    "priority": priority,
                    "hours_frontend": feat.get("hours_frontend", 0),
                    "hours_backend": feat.get("hours_backend", 0),
                    "hours_integration": feat.get("hours_integration", 0),
                    "enabled": enabled,
                    "locked": is_must,
                    "impact_if_removed": impact.get("impact_if_removed", ""),
                    "impact_if_added": impact.get("impact_if_added", ""),
                })

            tree.append({
                "module_id": mod_id,
                "module_name": mod_name,
                "app_id": app_id,
                "app_name": sys_name,
                "app_type": sys_type,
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
    total_integ_hours = 0

    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("enabled"):
                total_fe_hours += feat.get("hours_frontend", 0)
                total_be_hours += feat.get("hours_backend", 0)
                total_integ_hours += feat.get("hours_integration", 0)

    dev_hours = total_fe_hours + total_be_hours + total_integ_hours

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
        kw_map: dict[str, str] = {}
        for module_name, templates in mapping.items():
            if not templates:
                continue
            primary = templates[0]
            for word in module_name.lower().split("/"):
                word = word.strip()
                if word:
                    kw_map[word] = primary
        # Merge with static map (static map as base, knowledge base overrides)
        merged = dict(_FEATURE_SCREEN_MAP)
        merged.update(kw_map)
        return merged
    except Exception:
        pass

    return dict(_FEATURE_SCREEN_MAP)


# Feature name keywords → screen template mapping (comprehensive static fallback)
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
    # Auth (Extended)
    "otp": "otp_screen",
    "verification": "otp_screen",
    "verify code": "otp_screen",
    "forgot password": "forgot_password_screen",
    "reset password": "forgot_password_screen",
    "password recovery": "forgot_password_screen",
    # Scheduling
    "calendar view": "calendar_screen",
    "schedule view": "calendar_screen",
    "month view": "calendar_screen",
    "appointment list": "appointment_list_screen",
    "appointments": "appointment_list_screen",
    "my appointments": "appointment_list_screen",
    # Order / Tracking
    "order tracking": "order_tracking_screen",
    "shipment": "order_tracking_screen",
    "track order": "order_tracking_screen",
    "delivery tracking": "order_tracking_screen",
    # Admin / Data Management
    "user management": "table_view_screen",
    "data table": "table_view_screen",
    "manage users": "table_view_screen",
    "file upload": "file_upload_screen",
    "document upload": "file_upload_screen",
    "upload document": "file_upload_screen",
    "generate report": "report_screen",
    "export report": "report_screen",
    "reports dashboard": "report_screen",
    # Banking & Fintech
    "account overview": "account_overview_screen",
    "account balance": "account_overview_screen",
    "my account": "account_overview_screen",
    "bank account": "account_overview_screen",
    "transaction history": "transaction_history_screen",
    "transactions": "transaction_history_screen",
    "statement": "transaction_history_screen",
    "fund transfer": "fund_transfer_screen",
    "money transfer": "fund_transfer_screen",
    "send money": "fund_transfer_screen",
    "upi transfer": "fund_transfer_screen",
    "neft": "fund_transfer_screen",
    "card management": "card_management_screen",
    "manage card": "card_management_screen",
    "credit card": "card_management_screen",
    "debit card": "card_management_screen",
    "kyc verification": "kyc_verification_screen",
    "identity verification": "kyc_verification_screen",
    "document verification": "kyc_verification_screen",
    "loan application": "loan_application_screen",
    "apply loan": "loan_application_screen",
    "emi calculator": "loan_application_screen",
    "loan": "loan_application_screen",
    "investment dashboard": "investment_dashboard_screen",
    "portfolio": "investment_dashboard_screen",
    "investments": "investment_dashboard_screen",
    "mutual fund": "investment_dashboard_screen",
    "sip": "investment_dashboard_screen",
    "bill payment": "bill_payment_screen",
    "pay bill": "bill_payment_screen",
    "utility payment": "bill_payment_screen",
    "recharge": "bill_payment_screen",
    # Insurance
    "policy list": "policy_list_screen",
    "my policies": "policy_list_screen",
    "insurance policies": "policy_list_screen",
    "claim submission": "claim_submission_screen",
    "file claim": "claim_submission_screen",
    "submit claim": "claim_submission_screen",
    "insurance claim": "claim_submission_screen",
    "policy detail": "policy_detail_screen",
    "policy details": "policy_detail_screen",
    "coverage detail": "policy_detail_screen",
    # E-Commerce (extended)
    "product grid": "product_grid_screen",
    "product listing": "product_grid_screen",
    "shop": "product_grid_screen",
    "store": "product_grid_screen",
    "order history": "order_history_screen",
    "my orders": "order_history_screen",
    "past orders": "order_history_screen",
    "seller dashboard": "seller_dashboard_screen",
    "vendor dashboard": "seller_dashboard_screen",
    "merchant dashboard": "seller_dashboard_screen",
    "review": "review_screen",
    "write review": "review_screen",
    "rating": "review_screen",
    "feedback": "review_screen",
    # Logistics & Delivery
    "track delivery": "delivery_tracking_screen",
    "live tracking": "delivery_tracking_screen",
    "driver dashboard": "driver_dashboard_screen",
    "driver home": "driver_dashboard_screen",
    "rider dashboard": "driver_dashboard_screen",
    "warehouse": "warehouse_screen",
    "inventory management": "warehouse_screen",
    "stock management": "warehouse_screen",
    "inventory": "warehouse_screen",
    # Education & EdTech
    "course list": "course_list_screen",
    "my courses": "course_list_screen",
    "browse courses": "course_list_screen",
    "course catalog": "course_list_screen",
    "lesson player": "lesson_player_screen",
    "video lesson": "lesson_player_screen",
    "watch lesson": "lesson_player_screen",
    "course content": "lesson_player_screen",
    "quiz": "quiz_screen",
    "assessment": "quiz_screen",
    "test": "quiz_screen",
    "examination": "quiz_screen",
    "student dashboard": "student_dashboard_screen",
    "learner dashboard": "student_dashboard_screen",
    "my learning": "student_dashboard_screen",
    "classroom": "classroom_screen",
    "live class": "classroom_screen",
    "virtual classroom": "classroom_screen",
    "live session": "classroom_screen",
    # Real Estate & Property
    "property list": "property_list_screen",
    "property listing": "property_list_screen",
    "properties": "property_list_screen",
    "find property": "property_list_screen",
    "property detail": "property_detail_screen",
    "property details": "property_detail_screen",
    "house detail": "property_detail_screen",
    "virtual tour": "virtual_tour_screen",
    "360 view": "virtual_tour_screen",
    "property tour": "virtual_tour_screen",
    # Food & Restaurant
    "menu": "menu_screen",
    "food menu": "menu_screen",
    "restaurant menu": "menu_screen",
    "order food": "menu_screen",
    "order status": "order_status_screen",
    "food tracking": "order_status_screen",
    "delivery status": "order_status_screen",
    "restaurant list": "restaurant_list_screen",
    "find restaurant": "restaurant_list_screen",
    "nearby restaurant": "restaurant_list_screen",
    "food delivery": "restaurant_list_screen",
    "table reservation": "table_reservation_screen",
    "book table": "table_reservation_screen",
    "reserve table": "table_reservation_screen",
    "restaurant booking": "table_reservation_screen",
    # Travel & Hospitality
    "flight search": "flight_search_screen",
    "search flights": "flight_search_screen",
    "book flight": "flight_search_screen",
    "flight booking": "flight_search_screen",
    "hotel list": "hotel_list_screen",
    "find hotel": "hotel_list_screen",
    "hotel search": "hotel_list_screen",
    "hotel booking": "hotel_list_screen",
    "booking summary": "booking_summary_screen",
    "trip summary": "booking_summary_screen",
    "booking confirmation": "booking_summary_screen",
    "itinerary": "itinerary_screen",
    "trip planner": "itinerary_screen",
    "travel plan": "itinerary_screen",
    "trip details": "itinerary_screen",
    # HR & Workforce
    "employee directory": "employee_directory_screen",
    "staff directory": "employee_directory_screen",
    "team directory": "employee_directory_screen",
    "people": "employee_directory_screen",
    "leave request": "leave_request_screen",
    "apply leave": "leave_request_screen",
    "time off": "leave_request_screen",
    "leave management": "leave_request_screen",
    "timesheet": "timesheet_screen",
    "time tracking": "timesheet_screen",
    "log hours": "timesheet_screen",
    "work hours": "timesheet_screen",
    "payslip": "payslip_screen",
    "salary slip": "payslip_screen",
    "pay stub": "payslip_screen",
    "compensation": "payslip_screen",
    # Social & Community
    "feed": "feed_screen",
    "news feed": "feed_screen",
    "social feed": "feed_screen",
    "posts": "feed_screen",
    "story": "story_view_screen",
    "stories": "story_view_screen",
    "status update": "story_view_screen",
    "group list": "group_list_screen",
    "communities": "group_list_screen",
    "groups": "group_list_screen",
    "community": "group_list_screen",
    "event": "event_screen",
    "events": "event_screen",
    "meetup": "event_screen",
    "event details": "event_screen",
    # IoT & Smart Home
    "device grid": "device_grid_screen",
    "my devices": "device_grid_screen",
    "smart home": "device_grid_screen",
    "connected devices": "device_grid_screen",
    "device control": "device_control_screen",
    "thermostat": "device_control_screen",
    "device settings": "device_control_screen",
    "smart control": "device_control_screen",
    "alerts": "alerts_screen",
    "device alerts": "alerts_screen",
    "sensor alerts": "alerts_screen",
    "home alerts": "alerts_screen",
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


def build_prototype_screens(
    feature_tree: list[dict],
    prototype_mapping: list[dict] | None = None,
    project_context: dict | None = None,
) -> list[dict]:
    """Build prototype screen configs from the feature tree.

    Maps enabled features to screen templates using knowledge base patterns.
    Each screen includes the feature_id so the frontend can show/hide screens on toggle.
    Deduplicates by (app_id, template) so the same template can appear
    in different apps.

    If ``prototype_mapping`` (from the architect agent) is provided, merges its
    rich ``props`` (including customData) into matching screens.
    ``project_context`` adds projectName/clientName/industry to every screen.
    """
    screen_map = _build_screen_map()
    screens: list[dict] = []
    # Deduplicate by (app_id, template) — allows same template in different apps
    seen: set[tuple[str, str]] = set()

    # Build a lookup from architect mapping: (template) -> props
    arch_props: dict[str, dict] = {}
    for entry in (prototype_mapping or []):
        tmpl = entry.get("screen_template", "")
        if tmpl and entry.get("props"):
            arch_props[tmpl] = entry["props"]

    # Build app_id -> (app_name, app_type) mapping from feature_tree
    app_info: dict[str, dict] = {}
    for mod in feature_tree:
        aid = mod.get("app_id", "main")
        if aid not in app_info:
            app_info[aid] = {
                "appName": mod.get("app_name", "Main App"),
                "appType": mod.get("app_type", "mobile"),
            }

    ctx = project_context or {}

    def _make_props(template: str, app_id: str) -> dict:
        """Build merged props for a screen: project context + architect props."""
        props: dict = {}
        # Project-level context
        if ctx.get("projectName"):
            props["projectName"] = ctx["projectName"]
        if ctx.get("clientName"):
            props["clientName"] = ctx["clientName"]
        if ctx.get("industry"):
            props["industry"] = ctx["industry"]
        # App-level context
        info = app_info.get(app_id, {})
        props["appName"] = info.get("appName", "Main App")
        props["appType"] = info.get("appType", "mobile")
        # Merge architect-generated props (title, items, customData, etc.)
        if template in arch_props:
            props.update(arch_props[template])
        return props

    # Collect unique app_ids to add splash per app
    app_ids_seen: set[str] = set()

    for mod in feature_tree:
        app_id = mod.get("app_id", "main")

        # Add splash screen once per app
        if app_id not in app_ids_seen:
            app_ids_seen.add(app_id)
            key = (app_id, "splash_screen")
            if key not in seen:
                seen.add(key)
                screens.append({
                    "id": f"splash-{app_id}",
                    "template": "splash_screen",
                    "feature_id": None,
                    "app_id": app_id,
                    "props": _make_props("splash_screen", app_id),
                })

        # Try module-level mapping from knowledge base
        mod_name = mod.get("module_name", "").lower()
        try:
            patterns = get_screen_patterns()
            module_templates = patterns.get("module_to_template_mapping", {})
            for kb_mod, templates in module_templates.items():
                if kb_mod.lower() == mod_name and templates:
                    for tmpl in templates:
                        key = (app_id, tmpl)
                        if key not in seen:
                            seen.add(key)
                            first_feat = next(
                                (f for f in mod.get("features", []) if f.get("enabled")),
                                mod.get("features", [{}])[0] if mod.get("features") else {},
                            )
                            screens.append({
                                "id": f"screen-{first_feat.get('feature_id', mod_name)}",
                                "template": tmpl,
                                "feature_id": first_feat.get("feature_id"),
                                "enabled": first_feat.get("enabled", True),
                                "app_id": app_id,
                                "props": _make_props(tmpl, app_id),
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

            if template:
                key = (app_id, template)
                if key not in seen:
                    seen.add(key)
                    screens.append({
                        "id": f"screen-{feat.get('feature_id', '')}",
                        "template": template,
                        "feature_id": feat.get("feature_id"),
                        "enabled": feat.get("enabled", True),
                        "app_id": app_id,
                        "props": _make_props(template, app_id),
                    })

    return screens


async def toggle_feature(
    feature_id: str,
    enabled: bool,
    current_state: dict,
    prototype_mapping: list[dict] | None = None,
    project_context: dict | None = None,
) -> dict:
    """Toggle a feature and cascade changes through dependencies.

    Uses knowledge-base validation to check toggle rules and cascade impacts.
    """
    feature_tree = current_state.get("feature_tree", [])
    strategy = current_state.get("strategy", {})

    # Find the target feature and its module
    target_module_name = None
    target_module = None
    target_feature = None
    for mod in feature_tree:
        for feat in mod.get("features", []):
            if feat.get("feature_id") == feature_id:
                target_module_name = mod.get("module_name", "")
                target_module = mod
                target_feature = feat
                break
        if target_feature:
            break  # Break outer loop too

    # Module-level validation from knowledge base.
    # Only applies when the toggle would change the module's overall
    # enabled/disabled state — e.g. disabling the LAST enabled feature
    # effectively disables the module and should be checked against
    # toggle_blocks / hard_dependencies.  Individual feature toggles
    # within a module that stays enabled should never be blocked.
    impact_note = ""
    cascade_disabled = []
    if target_module_name and target_module:
        # Determine if this toggle would change the module's enabled state
        would_affect_module = False
        if not enabled:
            # Disabling: would this leave zero enabled features in the module?
            remaining_enabled = sum(
                1 for f in target_module.get("features", [])
                if f.get("enabled") and f.get("feature_id") != feature_id
            )
            would_affect_module = (remaining_enabled == 0)
        else:
            # Enabling: is the module currently fully disabled?
            any_currently_enabled = any(
                f.get("enabled") for f in target_module.get("features", [])
            )
            would_affect_module = not any_currently_enabled

        if would_affect_module:
            enabled_modules = _get_enabled_module_names(feature_tree)
            validation = validate_toggle(target_module_name, enabled, enabled_modules)
            if not validation["allowed"]:
                return {
                    "feature_tree": feature_tree,
                    "totals": calculate_totals(feature_tree, strategy),
                    "prototype_screens": build_prototype_screens(
                        feature_tree, prototype_mapping=prototype_mapping, project_context=project_context,
                    ),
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
    prototype_screens = build_prototype_screens(
        feature_tree, prototype_mapping=prototype_mapping, project_context=project_context,
    )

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
