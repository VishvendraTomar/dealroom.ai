"""Shared, deterministic inbound qualification policy."""

def positive_int(value, field):
    if type(value) is not int or value <= 0:
        raise ValueError(f"{field} must be a positive whole number")
    return value


def triage(profile, lead):
    """Return a review decision with the evidence and a concrete next step."""
    services = {item.strip().casefold() for item in profile["services"]}
    minimum = profile.get("minimum_usd")
    weeks = profile.get("minimum_weeks")
    service = (lead.get("service") or "").strip().casefold()
    budget = lead.get("budget_usd")
    deadline = lead.get("weeks_available")
    questions, conflicts = [], []
    if not service:
        questions.append("Which service do you need?")
    elif service not in services:
        conflicts.append(f"{service} is outside the service catalog")
    if not (lead.get("brief") or "").strip():
        questions.append("What must the first release do?")
    if budget is None:
        questions.append("What is your maximum budget in USD?")
    elif positive_int(budget, "budget_usd") < (minimum or 1):
        conflicts.append(f"USD {budget:,} is below the USD {minimum:,} minimum")
    if deadline is None:
        questions.append("How many weeks are available for delivery?")
    elif positive_int(deadline, "weeks_available") < (weeks or 1):
        conflicts.append(f"{deadline} weeks is below the {weeks}-week minimum")

    if conflicts:
        return "Review scope", conflicts + questions
    if questions:
        return "Ask first", questions
    return "Ready for analysis", [
        f"{service} matches the catalog, USD {budget:,} and {deadline} weeks meet minimums"
    ]
