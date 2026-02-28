"""Multi-Stakeholder Views — generates CTO/CFO/CEO perspectives of the same proposal."""


def generate_stakeholder_view(proposal_data: dict, role: str) -> dict:
    """Generate a stakeholder-specific view of the proposal.

    Returns a dict with hero_metrics, section_order, and tone adjustments.
    Pure computation — no LLM call needed for the MVP.
    """
    totals = proposal_data.get("totals", {})
    feature_tree = proposal_data.get("feature_tree", [])
    confidence = proposal_data.get("confidence_scores", {})
    strategy = proposal_data.get("strategy", {})
    devils_advocate = proposal_data.get("devils_advocate", {})
    win_prob = proposal_data.get("win_probability", {})

    total_cost = totals.get("total_cost", 0)
    timeline = totals.get("timeline_weeks", 0)
    team_size = totals.get("team_size", 0)
    dev_hours = totals.get("dev_hours", 0)

    # Count features
    total_features = sum(len(m.get("features", [])) for m in feature_tree)
    enabled_features = sum(
        sum(1 for f in m.get("features", []) if f.get("enabled"))
        for m in feature_tree
    )

    if role == "cto":
        return _cto_view(proposal_data, totals, feature_tree, confidence, total_cost, timeline, team_size, dev_hours, total_features, enabled_features)
    elif role == "cfo":
        return _cfo_view(proposal_data, totals, feature_tree, confidence, total_cost, timeline, team_size, dev_hours, strategy, win_prob)
    elif role == "ceo":
        return _ceo_view(proposal_data, totals, feature_tree, confidence, total_cost, timeline, team_size, strategy, devils_advocate, win_prob, enabled_features)
    else:
        return {"role": "full", "hero_metrics": [], "sections": [], "tone": "comprehensive"}


def _cto_view(proposal_data, totals, feature_tree, confidence, total_cost, timeline, team_size, dev_hours, total_features, enabled_features):
    cost_breakdown = totals.get("cost_breakdown", {})
    return {
        "role": "cto",
        "title": "Technical Architecture Overview",
        "subtitle": "Stack decisions, security posture, and scalability analysis",
        "tone": "technical",
        "hero_metrics": [
            {"label": "Tech Stack Confidence", "value": f"{round(confidence.get('tech_stack', 0) * 100)}%", "color": "blue"},
            {"label": "Development Hours", "value": f"{dev_hours:,}h", "color": "purple"},
            {"label": "Feature Coverage", "value": f"{enabled_features}/{total_features}", "color": "cyan"},
        ],
        "sections": [
            {
                "id": "architecture",
                "title": "Architecture Decisions",
                "priority": 1,
                "content_type": "tech_stack",
            },
            {
                "id": "modules",
                "title": "Module Breakdown & Technical Complexity",
                "priority": 2,
                "content_type": "modules_technical",
                "show_hours": True,
            },
            {
                "id": "security",
                "title": "Security & Compliance",
                "priority": 3,
                "content_type": "compliance",
            },
            {
                "id": "prototype",
                "title": "Interactive Prototype",
                "priority": 4,
                "content_type": "prototype",
            },
        ],
        "emphasis": {
            "show_hours_per_module": True,
            "show_tech_reasoning": True,
            "show_cost_breakdown": True,
            "frontend_hours": cost_breakdown.get("frontend", 0),
            "backend_hours": cost_breakdown.get("backend", 0),
        },
    }


def _cfo_view(proposal_data, totals, feature_tree, confidence, total_cost, timeline, team_size, strategy, win_prob):
    cost_breakdown = totals.get("cost_breakdown", {})
    # Calculate ROI estimate (simplified)
    roi_months = max(8, round(timeline * 0.6))

    # Payment milestones
    milestone_30 = round(total_cost * 0.3)
    milestone_40 = round(total_cost * 0.4)
    milestone_30_final = total_cost - milestone_30 - milestone_40

    return {
        "role": "cfo",
        "title": "Financial Analysis & ROI",
        "subtitle": "Cost breakdown, payment schedule, and return on investment",
        "tone": "financial",
        "hero_metrics": [
            {"label": "Total Investment", "value": f"${total_cost:,.0f}", "color": "green"},
            {"label": "ROI Timeline", "value": f"{roi_months} months", "color": "amber"},
            {"label": "Win Probability", "value": f"{round(win_prob.get('score', 0.7) * 100)}%", "color": "blue"},
        ],
        "sections": [
            {
                "id": "cost_summary",
                "title": "Investment Summary",
                "priority": 1,
                "content_type": "cost_breakdown",
            },
            {
                "id": "payment",
                "title": "Payment Milestones",
                "priority": 2,
                "content_type": "payment_schedule",
                "milestones": [
                    {"phase": "Kickoff (30%)", "amount": milestone_30, "trigger": "Project start + requirements sign-off"},
                    {"phase": "Mid-delivery (40%)", "amount": milestone_40, "trigger": "Core modules complete + UAT"},
                    {"phase": "Final (30%)", "amount": milestone_30_final, "trigger": "Go-live + 30-day warranty"},
                ],
            },
            {
                "id": "risk",
                "title": "Financial Risk Assessment",
                "priority": 3,
                "content_type": "risk_financial",
                "buffer_amount": round(total_cost * 0.1),
            },
            {
                "id": "comparison",
                "title": "Strategy Cost Comparison",
                "priority": 4,
                "content_type": "strategy_comparison",
            },
        ],
        "emphasis": {
            "show_cost_per_module": True,
            "show_payment_schedule": True,
            "show_roi": True,
            "cost_breakdown": cost_breakdown,
        },
    }


def _ceo_view(proposal_data, totals, feature_tree, confidence, total_cost, timeline, team_size, strategy, devils_advocate, win_prob, enabled_features):
    return {
        "role": "ceo",
        "title": "Strategic Overview",
        "subtitle": "Market opportunity, competitive advantage, and go-to-market timeline",
        "tone": "strategic",
        "hero_metrics": [
            {"label": "Time to Market", "value": f"{totals.get('timeline_weeks', 0)} weeks", "color": "purple"},
            {"label": "Win Probability", "value": f"{round(win_prob.get('score', 0.7) * 100)}%", "color": "emerald"},
            {"label": "Team Size", "value": f"{team_size} people", "color": "blue"},
        ],
        "sections": [
            {
                "id": "vision",
                "title": "Strategic Vision",
                "priority": 1,
                "content_type": "strategic_summary",
            },
            {
                "id": "timeline",
                "title": "Go-to-Market Timeline",
                "priority": 2,
                "content_type": "timeline_phases",
                "phases": [
                    {"name": "Phase 1: MVP", "weeks": max(1, round(timeline * 0.6)), "features": "Core modules"},
                    {"name": "Phase 2: Scale", "weeks": max(1, round(timeline * 0.4)), "features": "Advanced features"},
                ],
            },
            {
                "id": "strength",
                "title": "Proposal Strength Assessment",
                "priority": 3,
                "content_type": "devils_advocate_summary",
                "overall_strength": devils_advocate.get("overall_strength", 7),
            },
            {
                "id": "features",
                "title": "Feature Scope",
                "priority": 4,
                "content_type": "modules_strategic",
            },
        ],
        "emphasis": {
            "show_strategic_value": True,
            "show_competitive_edge": True,
            "show_timeline_phases": True,
        },
    }
