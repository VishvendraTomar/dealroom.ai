"""Import one opportunity per source record. Never start a model run on import."""

import hashlib
import json
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from config import settings
from models.database import DealSource, LeadReceipt, Proposal, generate_uuid
from services.qualification import triage


class IncomingLead(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    source: str = Field(min_length=1, max_length=100)
    external_id: str = Field(min_length=1, max_length=200)
    company: str = Field(min_length=1, max_length=200)
    project: str = Field(min_length=1, max_length=200)
    brief: str = Field(min_length=20, max_length=50000)
    service: str = Field(default="", max_length=200)
    budget_usd: int | None = Field(default=None, gt=0, strict=True, le=2147483647)
    weeks_available: int | None = Field(default=None, gt=0, strict=True, le=5200)


def profile():
    company = Path(__file__).resolve().parents[1] / "knowledge/company_profile.json"
    return {
        "services": json.loads(company.read_text(encoding="utf-8"))["specialties"],
        "minimum_usd": settings.MINIMUM_PROJECT_USD,
        "minimum_weeks": settings.MINIMUM_PROJECT_WEEKS,
    }


def digest(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()


async def import_lead(db, lead, *, commit=True):
    key = digest([lead.source.casefold(), lead.external_id])
    fingerprint = digest(lead.model_dump())
    existing = await db.get(LeadReceipt, key)
    if existing is None:
        deal_id = generate_uuid()
        proposal = Proposal(id=deal_id, client_name=lead.company, project_name=lead.project,
                            budget_high=lead.budget_usd, timeline_weeks_high=lead.weeks_available)
        try:
            db.add(proposal)
            await db.flush()
            db.add(DealSource(proposal_id=deal_id, source_type="text", status="ready",
                              display_name=lead.project, content_text=lead.brief))
            db.add(LeadReceipt(key=key, fingerprint=fingerprint, proposal_id=deal_id,
                               source=lead.source, external_id=lead.external_id, service=lead.service))
            if commit:
                await db.commit()
            else:
                await db.flush()
            return proposal, True
        except IntegrityError:
            if not commit:
                raise
            await db.rollback()
            existing = await db.get(LeadReceipt, key)
            if existing is None:
                raise
    if existing.fingerprint != fingerprint:
        raise ValueError("Source ID already exists with different content. Review the existing deal.")
    proposal = await db.get(Proposal, existing.proposal_id)
    if proposal is None:
        raise ValueError("This opportunity was previously removed.")
    return proposal, False


async def assess(db, proposal, sources, service=None):
    if service is None:
        service = await db.scalar(select(LeadReceipt.service).where(
            LeadReceipt.proposal_id == proposal.id))
    data = {
        "service": service or "",
        "brief": "\n".join(s.content_text or "" for s in sources),
        "budget_usd": proposal.budget_high,
        "weeks_available": proposal.timeline_weeks_high,
    }
    policy = profile()
    decision, reasons = triage(policy, data)
    return {
        "decision": decision, "reasons": reasons, "service": data["service"],
        "review_id": digest([proposal.id, policy, data, proposal.budget_low,
                             proposal.timeline_weeks_low, [s.id for s in sources]]),
    }
