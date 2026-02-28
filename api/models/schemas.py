from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


# ─── Agent Output Schemas (shared across all 3 agents) ──────────────────────


class Severity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class Point(BaseModel):
    """Green/neutral block — agent's findings and reasoning"""
    text: str
    page_ref: int | None = None


class Risk(BaseModel):
    """Red block — risks, contradictions, red flags"""
    id: str
    severity: Severity
    text: str
    page_ref: int | None = None


class GoodToKnow(BaseModel):
    """Amber block — informational pointer, non-interactive"""
    id: str
    note: str       # the informational text
    context: str    # one line: why this is worth knowing


class AnalystOutput(BaseModel):
    points: list[Point]
    risks: list[Risk]
    good_to_know: list[GoodToKnow]
    confidence: float


class ArchitectOutput(BaseModel):
    points: list[Point]
    risks: list[Risk]
    good_to_know: list[GoodToKnow]
    confidence: float


class EstimatorOutput(BaseModel):
    points: list[Point]
    risks: list[Risk]
    good_to_know: list[GoodToKnow]
    confidence: float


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
    question_id: str
    answer: str | dict | None = None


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


class ApplyScenarioRequest(BaseModel):
    disabled_feature_ids: list[str]
