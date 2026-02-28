"""Service for analyzing budget scenarios and generating compromise recommendations."""


async def analyze_budget_compromises(
    feature_tree: list[dict],
    strategies: dict,
    num_scenarios: int = 3,
) -> list[dict]:
    """Generate budget scenarios with pros/cons.

    Creates alternative budget scenarios by removing optional features
    and analyzing the impact.

    Args:
        feature_tree: List of modules with features
        strategies: Dict with conservative/balanced/aggressive strategies
        num_scenarios: Number of budget scenarios to generate

    Returns:
        List of budget scenarios with pros, cons, and risk assessment
    """
    balanced = strategies.get("balanced", {})
    base_cost = balanced.get("total_cost", 0)

    if not base_cost or not feature_tree:
        return []

    # Load dynamic pricing
    from services.knowledge_loader import get_pricing
    pricing = get_pricing()
    rate = pricing["hourly_rates"]["backend"]  # $20/hr
    overhead_pcts = pricing["overhead_percentages"]
    overhead_mult = 1 + overhead_pcts["qa"] + overhead_pcts["pm"] + overhead_pcts["buffer"]

    # Identify removable features (not locked)
    removable_features = []
    for module in feature_tree:
        for feature in module.get("features", []):
            if not feature.get("locked", False):
                hours = feature.get("hours_frontend", 0) + feature.get("hours_backend", 0)
                cost = hours * rate * overhead_mult
                removable_features.append({
                    "id": feature.get("feature_id", ""),
                    "name": feature.get("name", ""),
                    "module": module.get("module_name", ""),
                    "cost": int(cost),
                    "priority": feature.get("priority", "could"),
                    "complexity": feature.get("complexity", "medium"),
                })

    # Sort by priority (could > should) and cost
    priority_order = {"wont": 0, "could": 1, "should": 2, "must": 3}
    removable_features.sort(
        key=lambda f: (priority_order.get(f["priority"], 2), -f["cost"])
    )

    # Generate scenarios at different budget levels
    scenarios = []

    # Scenario 1: 85% of balanced budget
    scenario_85 = _generate_scenario(
        target_budget=int(base_cost * 0.85),
        base_cost=base_cost,
        removable_features=removable_features,
    )
    if scenario_85:
        scenarios.append(scenario_85)

    # Scenario 2: 70% of balanced budget (MVP)
    scenario_70 = _generate_scenario(
        target_budget=int(base_cost * 0.70),
        base_cost=base_cost,
        removable_features=removable_features,
    )
    if scenario_70:
        scenarios.append(scenario_70)

    # Scenario 3: Conservative strategy budget
    conservative = strategies.get("conservative", {})
    conservative_cost = conservative.get("total_cost", int(base_cost * 0.65))
    scenario_conservative = _generate_scenario(
        target_budget=conservative_cost,
        base_cost=base_cost,
        removable_features=removable_features,
    )
    if scenario_conservative and scenario_conservative["budget"] != scenario_70.get("budget"):
        scenarios.append(scenario_conservative)

    # Deduplicate by budget
    seen_budgets = set()
    unique_scenarios = []
    for s in scenarios:
        if s["budget"] not in seen_budgets:
            seen_budgets.add(s["budget"])
            unique_scenarios.append(s)

    return unique_scenarios[:num_scenarios]


def _generate_scenario(
    target_budget: int,
    base_cost: int,
    removable_features: list[dict],
) -> dict | None:
    """Generate a single budget scenario."""
    if target_budget >= base_cost:
        return None

    savings_needed = base_cost - target_budget
    removed = []
    total_savings = 0

    # Remove features until we hit target
    for feature in removable_features:
        if total_savings >= savings_needed:
            break
        removed.append(feature)
        total_savings += feature["cost"]

    if not removed:
        return None

    actual_budget = base_cost - total_savings

    # Generate pros/cons based on what was removed
    pros = _generate_pros(removed, actual_budget, base_cost)
    cons = _generate_cons(removed)
    risk = _assess_risk(removed, total_savings, base_cost)

    return {
        "budget": actual_budget,
        "removed_features": [f["id"] for f in removed],
        "removed_feature_names": [f["name"] for f in removed],
        "savings": total_savings,
        "pros": pros,
        "cons": cons,
        "risk_assessment": risk,
    }


def _generate_pros(removed: list[dict], budget: int, base_cost: int) -> list[str]:
    """Generate pros for a budget scenario."""
    pros = []
    savings_pct = round((base_cost - budget) / base_cost * 100)

    pros.append(f"{savings_pct}% cost reduction (${base_cost - budget:,} saved)")

    # Count removed by complexity
    simple_count = sum(1 for f in removed if f.get("complexity") == "simple")
    complex_count = sum(1 for f in removed if f.get("complexity") == "complex")

    if simple_count > complex_count:
        pros.append("Removes mostly simple features, preserving core complexity")
    if len(removed) <= 3:
        pros.append("Minimal feature reduction")

    # Timeline benefit (rough estimate: 1 week per 2 features)
    timeline_savings = len(removed) // 2
    if timeline_savings > 0:
        pros.append(f"Potential {timeline_savings}-week faster delivery")

    pros.append("Lower initial risk and faster market validation")

    return pros[:4]


def _generate_cons(removed: list[dict]) -> list[str]:
    """Generate cons for a budget scenario."""
    cons = []

    # Group by module
    modules = {}
    for f in removed:
        mod = f.get("module", "Unknown")
        modules.setdefault(mod, []).append(f["name"])

    for mod, features in modules.items():
        if len(features) == 1:
            cons.append(f"No {features[0]} functionality")
        else:
            cons.append(f"Limited {mod} capabilities ({len(features)} features removed)")

    # Check for should-have features
    should_count = sum(1 for f in removed if f.get("priority") == "should")
    if should_count > 0:
        cons.append(f"{should_count} recommended feature(s) deferred")

    # Add general cons
    if len(removed) > 5:
        cons.append("Significant feature reduction may limit user adoption")

    cons.append("May require Phase 2 investment for full functionality")

    return cons[:4]


def _assess_risk(removed: list[dict], savings: int, base_cost: int) -> str:
    """Assess risk level for a budget scenario."""
    savings_pct = savings / base_cost * 100

    # Check feature priorities
    must_removed = any(f.get("priority") == "must" for f in removed)
    should_count = sum(1 for f in removed if f.get("priority") == "should")
    complex_count = sum(1 for f in removed if f.get("complexity") == "complex")

    if must_removed:
        return "Critical - core functionality affected"

    if should_count >= 3 or savings_pct > 40:
        return "High - significant feature reduction may impact user experience"

    if should_count >= 1 or savings_pct > 25 or complex_count >= 2:
        return "Medium - core functionality preserved with some limitations"

    return "Low - mostly nice-to-have features deferred"


async def generate_key_factors(
    analyst_result: dict,
    architect_result: dict,
    estimator_result: dict,
) -> list[dict]:
    """Extract key factors from analysis results.

    Groups factors into Technical, Business, and Risk categories.
    """
    factors = {
        "Technical": [],
        "Business": [],
        "Risk": [],
    }

    # Technical factors from compliance and tech stack
    compliance = analyst_result.get("compliance_needs", [])
    for c in compliance[:3]:
        standard = c.get("standard", "")
        if standard:
            factors["Technical"].append(f"{standard} compliance required")

    tech = architect_result.get("tech_stack", {})
    if tech.get("frontend"):
        factors["Technical"].append(f"{tech['frontend']} frontend")
    if tech.get("database"):
        factors["Technical"].append(f"{tech['database']} database")

    # Business factors from signals
    timeline_signals = analyst_result.get("timeline_signals", {})
    if timeline_signals.get("detected"):
        indicators = timeline_signals.get("indicators", [])
        if indicators:
            factors["Business"].append(indicators[0])

    budget_signals = analyst_result.get("budget_signals", {})
    if budget_signals.get("detected"):
        factors["Business"].append("Budget-conscious client")

    # Module count as business factor
    modules = architect_result.get("modules", [])
    if modules:
        factors["Business"].append(f"{len(modules)} core modules identified")

    # Risk factors
    risks = analyst_result.get("risks", [])
    high_risks = [r for r in risks if r.get("severity") == "high"]
    for risk in high_risks[:2]:
        factors["Risk"].append(risk.get("description", "")[:80])

    # Confidence-based risks
    confidence = estimator_result.get("confidence_scores", {})
    low_confidence = [k for k, v in confidence.items() if isinstance(v, (int, float)) and v < 0.7]
    if low_confidence:
        factors["Risk"].append(f"Lower confidence in: {', '.join(low_confidence)}")

    # Clean up and deduplicate
    result = []
    for category, items in factors.items():
        unique_items = list(dict.fromkeys(items))[:4]  # Dedupe, limit to 4
        if unique_items:
            result.append({
                "category": category,
                "factors": unique_items,
            })

    return result
