from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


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


class ApplyScenarioRequest(BaseModel):
    disabled_feature_ids: list[str]
