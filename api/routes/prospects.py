"""Review drafts and promote a prospect into the existing deal workflow."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import Proposal, Prospect, get_db
from services.intake import IncomingLead, import_lead
from services.sample_prospects import demo_scan

router = APIRouter()
Status = Literal["review", "approved", "dismissed"]


class Review(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    version: int = Field(gt=0)
    action: Literal["save", "approve", "dismiss", "restore"]
    subject: str = Field(min_length=1, max_length=250, pattern=r"^[^\r\n]+$")
    body: str = Field(min_length=1, max_length=4000)


def card(row):
    return {key: getattr(row, key) for key in (
        "id", "company", "project", "service", "mode", "evidence", "subject",
        "body", "status", "version", "deal_id", "created_at",
    )}


@router.post("/api/prospects/demo")
async def sample(db: AsyncSession = Depends(get_db)):
    return await demo_scan(db)


@router.get("/api/prospects")
async def inbox(status: Status = "review", offset: int = Query(0, ge=0),
                db: AsyncSession = Depends(get_db)):
    rows = (await db.scalars(select(Prospect).where(Prospect.status == status)
                             .order_by(Prospect.created_at.desc(), Prospect.id)
                             .limit(26).offset(offset))).all()
    return {"items": [card(row) for row in rows[:25]], "more": len(rows) > 25}


@router.post("/api/prospects/{key}/review")
async def review(key: str, body: Review, db: AsyncSession = Depends(get_db)):
    expected = "dismissed" if body.action == "restore" else "review"
    status = {"approve": "approved", "dismiss": "dismissed"}.get(body.action, "review")
    changed = await db.execute(update(Prospect).where(
        Prospect.id == key, Prospect.version == body.version, Prospect.status == expected
    ).values(version=Prospect.version + 1, subject=body.subject, body=body.body, status=status))
    if changed.rowcount != 1:
        raise HTTPException(409, "Review changed or already handled. Reload the inbox.")
    row = await db.get(Prospect, key)
    if body.action == "approve":
        request = row.evidence["request"]
        lead = IncomingLead(
            source="scout-" + row.mode, external_id=key, company=row.company,
            project=row.project, service=row.service,
            brief=f"Public project request for review: {request['quote']}\nSource: {request['url']}",
        )
        deal, _ = await import_lead(db, lead, commit=False)
        deal.client_intel = row.evidence
        row.deal_id = deal.id
    await db.commit()
    return card(row)


@router.get("/api/session/{session_id}/intel")
async def intel(session_id: str, db: AsyncSession = Depends(get_db)):
    proposal = await db.get(Proposal, session_id)
    if proposal is None:
        raise HTTPException(404, "Deal not found")
    return {"status": "available" if proposal.client_intel else "unresearched",
            "evidence": proposal.client_intel}
