from typing import TypedDict


class ProposalState(TypedDict, total=False):
    rfp_text: str
    rfp_pages: list[dict]
    client_intel: dict
    requirements: list[dict]
    compliance_needs: list[str]
    ambiguities: list[dict]
    contradictions: list[dict]
    budget_signals: dict
    timeline_signals: dict
    user_interventions: list[dict]
    confirmed_assumptions: list[dict]
    tech_stack: dict
    modules: list[dict]
    architecture_notes: str
    prototype_mapping: list[dict]
    strategies: dict  # conservative, balanced, aggressive
    feature_estimates: list[dict]
    cost_breakdown: dict
    confidence_scores: dict
    risks: list[dict]
    feature_dependencies: dict
    impact_notes: list[dict]
    prototype_config: dict
    current_phase: str
    agent_messages: list[dict]
    # Innovation: Feasibility Gateway
    feasibility_result: dict
    ask_back_responses: dict
    # Innovation: Adversarial debate
    debate_history: list[dict]
    # Innovation: Devil's Advocate
    devils_advocate_objections: list[dict]
    counter_arguments: list[dict]
    vulnerability_map: dict
    # Innovation: Win Probability
    win_probability: float
    win_probability_factors: dict
    # Innovation: Evolution Trail
    evolution_trail: list[dict]
