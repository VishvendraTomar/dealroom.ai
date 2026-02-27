from datetime import datetime

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


# ─── Client Schemas ───────────────────────────────────────────────────────────


class CreateClientRequest(BaseModel):
    name: str
    domain: str | None = None


class UpdateClientRequest(BaseModel):
    name: str | None = None
    domain: str | None = None
    intel: dict | None = None


class ClientResponse(BaseModel):
    id: str
    name: str
    domain: str | None
    intel: dict
    created_at: datetime

    model_config = {"from_attributes": True}


class ClientListResponse(BaseModel):
    clients: list[ClientResponse]


# ─── Case Study Schemas ───────────────────────────────────────────────────────


class CaseStudyOutcome(BaseModel):
    metric: str
    value: str
    timeframe: str | None = None


class CreateCaseStudyRequest(BaseModel):
    title: str
    domain: str
    client_type: str | None = None
    summary: str
    challenges: list[str] = []
    solutions: list[str] = []
    outcomes: list[dict] = []
    tech_stack: list[str] = []
    timeline_weeks: int | None = None
    budget_range: str | None = None
    team_size: int | None = None


class CaseStudyResponse(BaseModel):
    id: str
    title: str
    domain: str
    client_type: str | None
    summary: str
    challenges: list
    solutions: list
    outcomes: list
    tech_stack: list
    timeline_weeks: int | None
    budget_range: str | None
    team_size: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class CaseStudyMatchResponse(BaseModel):
    """Case study with relevance summary for proposal matching."""
    id: str
    title: str
    domain: str
    relevance_summary: str
    outcomes: list
    budget_range: str | None
    timeline_weeks: int | None


# ─── Budget Scenario Schemas ──────────────────────────────────────────────────


class BudgetScenario(BaseModel):
    budget: int
    removed_features: list[str]
    pros: list[str]
    cons: list[str]
    risk_assessment: str


class KeyFactor(BaseModel):
    category: str  # Technical, Business, Risk
    factors: list[str]


class UploadResponse(BaseModel):
    session_id: str
    filename: str
    status: str


class InterventionRequest(BaseModel):
    type: str
    value: str


class AskBackResponse(BaseModel):
    answer: str


class ToggleRequest(BaseModel):
    feature_id: str
    enabled: bool


class DiscussionRequest(BaseModel):
    message: str


class StrategySelectRequest(BaseModel):
    strategy: str  # conservative, balanced, aggressive


class TrackEventRequest(BaseModel):
    event_type: str
    event_data: dict = {}
