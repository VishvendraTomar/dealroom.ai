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


class Client(Base):
    """Client/organization that can have multiple proposals."""
    __tablename__ = "clients"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    domain = Column(String, nullable=True)  # healthcare, fintech, ecommerce, etc.
    intel = Column(JSON, default=dict)  # competitive intelligence
    created_at = Column(DateTime, default=utcnow)


class CaseStudy(Base):
    """Knowledge base of past projects for matching."""
    __tablename__ = "case_studies"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    domain = Column(String, nullable=False)  # healthcare, fintech, ecommerce, etc.
    client_type = Column(String, nullable=True)  # startup, enterprise, agency
    summary = Column(Text, nullable=False)
    challenges = Column(JSON, default=list)
    solutions = Column(JSON, default=list)
    outcomes = Column(JSON, default=list)
    tech_stack = Column(JSON, default=list)
    timeline_weeks = Column(Integer, nullable=True)
    budget_range = Column(String, nullable=True)  # "100k-150k", "150k-200k"
    team_size = Column(Integer, nullable=True)
    source_file = Column(String, nullable=True)  # PDF filename if uploaded
    created_at = Column(DateTime, default=utcnow)


class Proposal(Base):
    __tablename__ = "proposals"

    id = Column(String, primary_key=True, default=generate_uuid)
    slug = Column(String, unique=True, default=generate_slug, index=True)
    client_id = Column(String, ForeignKey("clients.id"), nullable=True)
    rfp_filename = Column(String, default="")
    rfp_text = Column(Text, default="")
    rfp_pages = Column(JSON, default=list)
    client_name = Column(String, default="")
    client_intel = Column(JSON, default=dict)
    status = Column(String, default="draft")  # draft, parsing, analyzed, ready, shared
    selected_strategy = Column(String, nullable=True)
    living_proposal_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    shared_at = Column(DateTime, nullable=True)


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
    agent_messages = Column(JSON, default=list)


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


async def get_db():
    async with async_session() as session:
        yield session
