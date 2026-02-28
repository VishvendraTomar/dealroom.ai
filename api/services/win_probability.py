"""Win Probability Engine — calculates likelihood of winning the deal."""

from __future__ import annotations


def calculate_win_probability(
    analyst_result: dict | None = None,
    architect_result: dict | None = None,
    estimator_result: dict | None = None,
    devils_advocate_result: dict | None = None,
    analytics_events: list[dict] | None = None,
) -> dict:
    """Calculate a win probability score (0-1) with factor breakdown."""

    factors = {}

    # Factor 1: Scope Match — how complete is the requirements coverage
    if analyst_result:
        reqs = analyst_result.get("requirements", [])
        ambiguities = analyst_result.get("ambiguities", [])
        high_ambiguities = sum(1 for a in ambiguities if a.get("severity") == "high")
        if reqs:
            clarity = max(0, 1.0 - (high_ambiguities / max(len(reqs), 1)))
            factors["scope_match"] = round(min(clarity, 0.95), 2)
        else:
            factors["scope_match"] = 0.5
    else:
        factors["scope_match"] = 0.5

    # Factor 2: Budget Alignment — based on confidence and budget signals
    if estimator_result:
        scores = estimator_result.get("confidence_scores", {})
        est_conf = scores.get("estimates", 0.6)
        budget_detected = bool(analyst_result and analyst_result.get("budget_signals", {}).get("detected"))
        factors["budget_alignment"] = round(est_conf * (1.1 if budget_detected else 0.9), 2)
        factors["budget_alignment"] = min(factors["budget_alignment"], 1.0)
    else:
        factors["budget_alignment"] = 0.5

    # Factor 3: Timeline Feasibility
    if estimator_result:
        scores = estimator_result.get("confidence_scores", {})
        factors["timeline_feasibility"] = round(scores.get("timeline", 0.6), 2)
    else:
        factors["timeline_feasibility"] = 0.5

    # Factor 4: Technical Confidence
    if architect_result:
        tech = architect_result.get("tech_stack", {})
        has_reasoning = bool(tech.get("reasoning"))
        modules = architect_result.get("modules", [])
        factors["technical_confidence"] = round(
            0.7 + (0.1 if has_reasoning else 0) + (0.1 if len(modules) >= 3 else 0) + (0.1 if len(modules) >= 5 else 0),
            2,
        )
        factors["technical_confidence"] = min(factors["technical_confidence"], 1.0)
    else:
        factors["technical_confidence"] = 0.5

    # Factor 5: Risk Level (inverted — lower risk = higher probability)
    if analyst_result:
        risks = analyst_result.get("risks", [])
        high_risks = sum(1 for r in risks if r.get("severity") in ("high", "critical"))
        if risks:
            risk_ratio = high_risks / len(risks)
            factors["risk_level"] = round(1.0 - risk_ratio * 0.6, 2)
        else:
            factors["risk_level"] = 0.85
    else:
        factors["risk_level"] = 0.7

    # Factor 6: Proposal Strength (from devil's advocate)
    if devils_advocate_result:
        strength = devils_advocate_result.get("overall_strength", 7)
        factors["proposal_strength"] = round(strength / 10, 2)
    else:
        factors["proposal_strength"] = 0.7

    # Factor 7: Engagement Signal (from client analytics)
    if analytics_events:
        toggles = sum(1 for e in analytics_events if e.get("event_type") == "toggle")
        discussions = sum(1 for e in analytics_events if e.get("event_type") == "discussion")
        views = sum(1 for e in analytics_events if e.get("event_type") == "page_view")
        # Engagement is positive — more interaction = more interest
        engagement = min(0.3 + toggles * 0.05 + discussions * 0.1 + views * 0.02, 1.0)
        factors["engagement_signal"] = round(engagement, 2)

    # Weighted average
    weights = {
        "scope_match": 0.20,
        "budget_alignment": 0.20,
        "timeline_feasibility": 0.10,
        "technical_confidence": 0.15,
        "risk_level": 0.15,
        "proposal_strength": 0.10,
        "engagement_signal": 0.10,
    }

    total_weight = sum(weights.get(k, 0) for k in factors)
    if total_weight == 0:
        score = 0.5
    else:
        score = sum(factors[k] * weights.get(k, 0) for k in factors) / total_weight

    return {
        "score": round(min(max(score, 0.0), 1.0), 3),
        "factors": factors,
    }
