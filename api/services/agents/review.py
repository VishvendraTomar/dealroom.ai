"""Bounded review of a priced scope. Models cannot set prices or approve changes."""

from collections import Counter
from copy import deepcopy

from services.agents.estimator import build_deterministic_estimates


def scope_option(architecture, estimate, analyst):
    """Offer at most one reversible change from a concentrated module."""
    enriched = architecture.get("_enriched_modules")
    features = [f for f in estimate.get("features", []) if f.get("in_balanced")]
    if not enriched or len(features) < 2:
        return None
    hours = Counter()
    for feature in features:
        hours[feature["module"]] += feature["total_hours"]
    module, subtotal = hours.most_common(1)[0]
    if subtotal <= 0 or subtotal < sum(hours.values()) * 0.35:
        return None
    optional = [f for f in features if f["module"] == module
                and f["priority"] in ("should_have", "should") and f["total_hours"] > 0]
    if not optional:
        return None

    candidate = max(optional, key=lambda f: f["total_hours"])
    name = candidate["name"]
    revised = deepcopy(architecture)
    matches = [f for m in revised["_enriched_modules"] for f in m["features"]
               if f["name"].casefold() == name.casefold()]
    if len(matches) != 1 or matches[0].get("priority") not in ("should", "should_have"):
        return None
    matches[0]["priority"] = "could_have"
    for m in revised["modules"]:
        if m.get("name") == module:
            for f in m.get("features", []):
                if f.get("name") == name:
                    f["priority"] = "could_have"

    priced = build_deterministic_estimates(revised["_enriched_modules"], revised, analyst)
    old = estimate["strategies"]["balanced"]
    new = priced["strategies"]["balanced"]
    if not (0 < new["total_cost"] < old["total_cost"]):
        return None
    if Counter(old["features_included"]) != Counter(new["features_included"]) + Counter([name]):
        return None
    for key in ("conservative", "aggressive"):
        before, after = estimate["strategies"][key], priced["strategies"][key]
        if before["total_cost"] != after["total_cost"] or before["features_included"] != after["features_included"]:
            return None
        after["description"] = before.get("description", "")
    change = {"module": module, "feature": name, "feature_id": candidate["id"],
              "before_usd": old["total_cost"], "after_usd": new["total_cost"]}
    new["description"] = f"Balanced scope with {name} moved to phase two."
    priced["summary"] = new["description"]
    priced["risks"] = estimate.get("risks", [])
    challenge = {
        "target_point": name,
        "message": (f"{module} accounts for {subtotal / sum(hours.values()):.0%} of balanced "
                    f"development hours. Can we defer {name} to phase two without breaking "
                    "a requirement or dependency? Rebut if uncertain."),
    }
    return challenge, change, revised, priced
