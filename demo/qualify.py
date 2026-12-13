"""Triage incoming software project briefs before paying for proposal generation."""

import json
import sys
from pathlib import Path


def positive_int(value, field):
    if type(value) is not int or value <= 0:
        raise ValueError(f"{field} must be a positive whole number")
    return value


def triage(profile, lead):
    """Return a review decision with the evidence and a concrete next step."""
    services = {item.strip().casefold() for item in profile["services"]}
    minimum = positive_int(profile["minimum_usd"], "minimum_usd")
    weeks = positive_int(profile["minimum_weeks"], "minimum_weeks")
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
    elif positive_int(budget, "budget_usd") < minimum:
        conflicts.append(f"USD {budget:,} is below the USD {minimum:,} minimum")
    if deadline is None:
        questions.append("How many weeks are available for delivery?")
    elif positive_int(deadline, "weeks_available") < weeks:
        conflicts.append(f"{deadline} weeks is below the {weeks}-week minimum")

    if conflicts:
        return "Review scope", conflicts + questions
    if questions:
        return "Ask first", questions
    return "Ready for analysis", [
        f"{service} matches the catalog, USD {budget:,} and {deadline} weeks meet minimums"
    ]


def main(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    for lead in data["leads"]:
        decision, details = triage(data["profile"], lead)
        print(f"{lead['company']} | {decision}")
        for detail in details:
            print(f"  - {detail}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name("sample.json"))
