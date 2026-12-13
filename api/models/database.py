import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def generate_uuid() -> str:
    return str(uuid.uuid4())


def generate_slug() -> str:
    return uuid.uuid4().hex[:12]


def utcnow():
    return datetime.now(timezone.utc)


class Proposal(Base):
    __tablename__ = "proposals"

    id = Column(String, primary_key=True, default=generate_uuid)
    slug = Column(String, unique=True, default=generate_slug, index=True)
    rfp_filename = Column(String, default="")
    rfp_text = Column(Text, default="")
    rfp_pages = Column(JSON, default=list)
    client_name = Column(String, default="")
    project_name = Column(String, default="")
    industry = Column(String, default="")
    client_intel = Column(JSON, default=dict)
    content_hash = Column(String, default="")
    status = Column(String, default="draft")  # draft, parsing, analyzed, ready, shared
    deal_stage = Column(String, default="gathering")  # gathering, analyzing, ready, shared
    selected_strategy = Column(String, nullable=True)
    living_proposal_data = Column(JSON, nullable=True)
    budget_low = Column(Integer, nullable=True)       # USD, user-provided or AI-detected
    budget_high = Column(Integer, nullable=True)      # USD
    timeline_weeks_low = Column(Integer, nullable=True)
    timeline_weeks_high = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    shared_at = Column(DateTime, nullable=True)


class LeadReceipt(Base):
    __tablename__ = "lead_receipts"

    key = Column(String, primary_key=True)
    fingerprint = Column(String, nullable=False)
    proposal_id = Column(String, ForeignKey("proposals.id"), unique=True, nullable=False)
    source = Column(String, nullable=False)
    external_id = Column(String, nullable=False)
    service = Column(String, default="")
    review = Column(JSON, nullable=True)


class DealSource(Base):
    __tablename__ = "deal_sources"

    id = Column(String, primary_key=True, default=generate_uuid)
    proposal_id = Column(String, ForeignKey("proposals.id"), nullable=False, index=True)
    source_type = Column(String, nullable=False)  # "file", "text", "link"
    file_type = Column(String, nullable=True)  # "pdf", "docx", "xlsx", "image", "unknown"
    original_name = Column(String, default="")  # filename or "Pasted text" or URL
    display_name = Column(String, default="")  # user-editable label
    content_text = Column(Text, default="")  # extracted/parsed text content
    status = Column(String, default="uploading")  # uploading, processing, ready, error
    error_message = Column(Text, nullable=True)
    metadata_ = Column("metadata", JSON, default=dict)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)


class AnalysisState(Base):
    __tablename__ = "analysis_state"

    id = Column(String, primary_key=True, default=generate_uuid)
    proposal_id = Column(String, ForeignKey("proposals.id"), nullable=False)
    requirements = Column(JSON, default=list)
    tech_stack = Column(JSON, default=dict)
    modules = Column(JSON, default=list)
    strategies = Column(JSON, default=dict)
    risks = Column(JSON, default=list)
    confidence_scores = Column(JSON, default=dict)
    prototype_config = Column(JSON, default=dict)
    case_studies = Column(JSON, default=list)
    feature_estimates = Column(JSON, default=list)
    agent_messages = Column(JSON, default=list)
    impact_notes = Column(JSON, default=list)


class CaseStudy(Base):
    __tablename__ = "case_studies"

    id = Column(String, primary_key=True, default=generate_uuid)
    domain = Column(String, nullable=False, index=True)
    title = Column(String, nullable=False)
    summary = Column(Text, default="")
    challenges = Column(JSON, default=list)
    solutions = Column(JSON, default=list)
    key_features = Column(JSON, default=list)
    tech_stack = Column(JSON, default=list)
    timeline_weeks = Column(Integer, nullable=True)
    budget_range = Column(String, nullable=True)
    team_size = Column(Integer, nullable=True)
    source_file = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    proposal_id = Column(String, ForeignKey("proposals.id"), nullable=False)
    event_type = Column(String, nullable=False)
    event_data = Column(JSON, default=dict)
    created_at = Column(DateTime, default=utcnow)


class Discussion(Base):
    __tablename__ = "discussions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    proposal_id = Column(String, ForeignKey("proposals.id"), nullable=False)
    sender = Column(String, nullable=False)  # "client" or "ai"
    message = Column(Text, nullable=False)
    ai_response = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        # Migrate: add constraint columns to existing proposals table
        for col in ("budget_low", "budget_high", "timeline_weeks_low", "timeline_weeks_high"):
            try:
                await conn.execute(
                    __import__("sqlalchemy").text(
                        f"ALTER TABLE proposals ADD COLUMN {col} INTEGER"
                    )
                )
            except Exception:
                pass  # Column already exists


async def get_db():
    async with async_session() as session:
        yield session


class Prospect(Base):
    __tablename__ = "prospects"

    id = Column(String, primary_key=True)
    mode = Column(String, nullable=False)
    company = Column(String, nullable=False)
    project = Column(String, nullable=False)
    service = Column(String, nullable=False)
    evidence = Column(JSON, nullable=False)
    subject = Column(String, nullable=False)
    body = Column(Text, nullable=False)
    status = Column(String, default="review", nullable=False)
    version = Column(Integer, default=1, nullable=False)
    deal_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow)
