# Prototype mapper service
# Maps RFP modules to screen templates and validates template IDs

import logging

logger = logging.getLogger(__name__)

VALID_TEMPLATES = {
    # Core / Auth
    "splash_screen",
    "login_screen",
    "signup_form",
    "onboarding_steps",
    "otp_screen",
    "forgot_password_screen",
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
    # Scheduling
    "calendar_screen",
    "appointment_list_screen",
    # Order / Tracking
    "order_tracking_screen",
    # Admin / Data Management
    "table_view_screen",
    "file_upload_screen",
    "report_screen",
    # Banking & Fintech
    "account_overview_screen",
    "transaction_history_screen",
    "fund_transfer_screen",
    "card_management_screen",
    "kyc_verification_screen",
    "loan_application_screen",
    "investment_dashboard_screen",
    "bill_payment_screen",
    # Insurance
    "policy_list_screen",
    "claim_submission_screen",
    "policy_detail_screen",
    # E-Commerce (extended)
    "product_grid_screen",
    "order_history_screen",
    "seller_dashboard_screen",
    "review_screen",
    # Logistics & Delivery
    "delivery_tracking_screen",
    "driver_dashboard_screen",
    "warehouse_screen",
    # Education & EdTech
    "course_list_screen",
    "lesson_player_screen",
    "quiz_screen",
    "student_dashboard_screen",
    "classroom_screen",
    # Real Estate & Property
    "property_list_screen",
    "property_detail_screen",
    "virtual_tour_screen",
    # Food & Restaurant
    "menu_screen",
    "order_status_screen",
    "restaurant_list_screen",
    "table_reservation_screen",
    # Travel & Hospitality
    "flight_search_screen",
    "hotel_list_screen",
    "booking_summary_screen",
    "itinerary_screen",
    # HR & Workforce
    "employee_directory_screen",
    "leave_request_screen",
    "timesheet_screen",
    "payslip_screen",
    # Social & Community
    "feed_screen",
    "story_view_screen",
    "group_list_screen",
    "event_screen",
    # IoT & Smart Home
    "device_grid_screen",
    "device_control_screen",
    "alerts_screen",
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
    "otp": "otp_screen",
    "verification": "otp_screen",
    "forgot_password": "forgot_password_screen",
    "reset_password": "forgot_password_screen",
    "calendar": "calendar_screen",
    "appointment_list": "appointment_list_screen",
    "appointments": "appointment_list_screen",
    "order_tracking": "order_tracking_screen",
    "tracking": "order_tracking_screen",
    "table_view": "table_view_screen",
    "data_table": "table_view_screen",
    "file_upload": "file_upload_screen",
    "report": "report_screen",
    # Banking & Fintech
    "account_overview": "account_overview_screen",
    "account_balance": "account_overview_screen",
    "transaction_history": "transaction_history_screen",
    "transactions": "transaction_history_screen",
    "fund_transfer": "fund_transfer_screen",
    "money_transfer": "fund_transfer_screen",
    "card_management": "card_management_screen",
    "card_manage": "card_management_screen",
    "kyc_verification": "kyc_verification_screen",
    "identity_verification": "kyc_verification_screen",
    "loan_application": "loan_application_screen",
    "loan": "loan_application_screen",
    "investment_dashboard": "investment_dashboard_screen",
    "investment": "investment_dashboard_screen",
    "portfolio": "investment_dashboard_screen",
    "bill_payment": "bill_payment_screen",
    "pay_bill": "bill_payment_screen",
    # Insurance
    "policy_list": "policy_list_screen",
    "policies": "policy_list_screen",
    "claim_submission": "claim_submission_screen",
    "claim": "claim_submission_screen",
    "policy_detail": "policy_detail_screen",
    # E-Commerce
    "product_grid": "product_grid_screen",
    "order_history": "order_history_screen",
    "my_orders": "order_history_screen",
    "seller_dashboard": "seller_dashboard_screen",
    "vendor_dashboard": "seller_dashboard_screen",
    "review": "review_screen",
    "rating": "review_screen",
    # Logistics
    "delivery_tracking": "delivery_tracking_screen",
    "live_tracking": "delivery_tracking_screen",
    "driver_dashboard": "driver_dashboard_screen",
    "rider_dashboard": "driver_dashboard_screen",
    "warehouse": "warehouse_screen",
    "inventory": "warehouse_screen",
    # Education
    "course_list": "course_list_screen",
    "courses": "course_list_screen",
    "lesson_player": "lesson_player_screen",
    "lesson": "lesson_player_screen",
    "quiz": "quiz_screen",
    "assessment": "quiz_screen",
    "student_dashboard": "student_dashboard_screen",
    "learner": "student_dashboard_screen",
    "classroom": "classroom_screen",
    "live_class": "classroom_screen",
    # Real Estate
    "property_list": "property_list_screen",
    "properties": "property_list_screen",
    "property_detail": "property_detail_screen",
    "virtual_tour": "virtual_tour_screen",
    "tour_360": "virtual_tour_screen",
    # Food
    "menu": "menu_screen",
    "food_menu": "menu_screen",
    "order_status": "order_status_screen",
    "food_tracking": "order_status_screen",
    "restaurant_list": "restaurant_list_screen",
    "restaurants": "restaurant_list_screen",
    "table_reservation": "table_reservation_screen",
    "reserve_table": "table_reservation_screen",
    # Travel
    "flight_search": "flight_search_screen",
    "flights": "flight_search_screen",
    "hotel_list": "hotel_list_screen",
    "hotels": "hotel_list_screen",
    "booking_summary": "booking_summary_screen",
    "trip_summary": "booking_summary_screen",
    "itinerary": "itinerary_screen",
    "trip_planner": "itinerary_screen",
    # HR
    "employee_directory": "employee_directory_screen",
    "staff_directory": "employee_directory_screen",
    "leave_request": "leave_request_screen",
    "leave": "leave_request_screen",
    "timesheet": "timesheet_screen",
    "time_tracking": "timesheet_screen",
    "payslip": "payslip_screen",
    "salary": "payslip_screen",
    # Social
    "feed": "feed_screen",
    "news_feed": "feed_screen",
    "story_view": "story_view_screen",
    "stories": "story_view_screen",
    "group_list": "group_list_screen",
    "communities": "group_list_screen",
    "event": "event_screen",
    "events": "event_screen",
    # IoT
    "device_grid": "device_grid_screen",
    "smart_home": "device_grid_screen",
    "devices": "device_grid_screen",
    "device_control": "device_control_screen",
    "thermostat": "device_control_screen",
    "alerts": "alerts_screen",
    "device_alerts": "alerts_screen",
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
    from services.dependency_engine import _FEATURE_SCREEN_MAP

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
