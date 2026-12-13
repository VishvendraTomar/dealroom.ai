import asyncio
import base64
import json
import logging
import os
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile, File
from pydantic import BaseModel, Field, PositiveInt
from services.intake import IncomingLead, import_lead, assess, profile
from models.database import LeadReceipt
from services.agents.orchestrator import is_running
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from config import UPLOADS_DIR, MODEL_FAST
from models.database import DealSource, Proposal, get_db, async_session, generate_uuid
from services.parser import parse_document
from services.agents._llm import call_llm, extract_json

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory progress tracking for source processing
_source_progress: dict[str, list[dict]] = {}

# Allowed file extensions
FILE_EXTENSIONS = {
    ".pdf": "pdf",
    ".docx": "docx",
    ".xlsx": "xlsx",
    ".xls": "xlsx",
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
    ".webp": "image",
}

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}

MIME_MAP = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}


# ─── Request/Response Schemas ─────────────────────────────────────────────────


class CreateDealRequest(BaseModel):
    client_name: str = ""
    project_name: str = ""
    industry: str = ""


class UpdateSourceRequest(BaseModel):
    display_name: Optional[str] = None
    sort_order: Optional[int] | None = None


class TextSourceRequest(BaseModel):
    content: str
    display_name: str = "Pasted text"


class LinkSourceRequest(BaseModel):
    url: str
    display_name: str = ""


class ReviewRequest(BaseModel):
    service: str | None = Field(default=None, max_length=200)
    review_id: str | None = None


@router.post("/api/leads")
async def receive_lead(body: IncomingLead, db: AsyncSession = Depends(get_db)):
    try:
        proposal, created = await import_lead(db, body)
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    return {"created": created, "deal_id": proposal.id,
            "qualification": await qualification(proposal.id, db)}


@router.get("/api/deals/{deal_id}/qualification")
async def qualification(deal_id: str, db: AsyncSession = Depends(get_db)):
    proposal = await db.get(Proposal, deal_id)
    if not proposal:
        raise HTTPException(404, "Deal not found")
    sources = (await db.scalars(select(DealSource).where(
        DealSource.proposal_id == deal_id, DealSource.status == "ready"
    ).order_by(DealSource.sort_order, DealSource.id))).all()
    return await assess(db, proposal, sources)


class DealConstraints(BaseModel):
    budget_low: PositiveInt | None = None
    budget_high: PositiveInt | None = None
    timeline_weeks_low: PositiveInt | None = None
    timeline_weeks_high: PositiveInt | None = None


# ─── Endpoints ────────────────────────────────────────────────────────────────


@router.post("/api/deals")
async def create_deal(
    body: CreateDealRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create a new deal workspace."""
    proposal = Proposal(
        client_name=body.client_name,
        project_name=body.project_name,
        industry=body.industry,
        deal_stage="gathering",
        status="draft",
    )
    db.add(proposal)
    await db.commit()
    await db.refresh(proposal)

    return {
        "deal_id": proposal.id,
        "slug": proposal.slug,
        "client_name": proposal.client_name,
        "project_name": proposal.project_name,
    }


@router.post("/api/deals/{deal_id}/sources/file")
async def add_file_source(
    deal_id: str,
    file: UploadFile = File(...),
    display_name: str = Form(""),
    db: AsyncSession = Depends(get_db),
):
    """Upload a file source (PDF, DOCX, XLSX, PNG, JPG, WEBP)."""
    # Verify deal exists
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    filename = file.filename or "unknown"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in FILE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Supported: {', '.join(FILE_EXTENSIONS.keys())}",
        )

    file_type = FILE_EXTENSIONS[ext]

    # Save file to disk
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    content = await file.read()
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOADS_DIR / unique_name

    dest.write_bytes(content)

    # Get next sort order
    count_stmt = select(func.count(DealSource.id)).where(DealSource.proposal_id == deal_id)
    count_row = await db.execute(count_stmt)
    sort_order = count_row.scalar() or 0

    # Create source record
    source = DealSource(
        proposal_id=deal_id,
        source_type="file",
        file_type=file_type,
        original_name=filename,
        display_name=display_name or _auto_display_name(filename),
        status="processing",
        sort_order=sort_order,
        metadata_={"file_path": str(dest), "file_size": len(content)},
    )
    db.add(source)
    await db.commit()
    await db.refresh(source)

    # Process in background
    asyncio.create_task(_process_file_source(source.id, str(dest), ext, content))

    return {
        "source_id": source.id,
        "status": "processing",
        "display_name": source.display_name,
        "file_type": file_type,
        "original_name": filename,
    }


@router.post("/api/deals/{deal_id}/sources/text")
async def add_text_source(
    deal_id: str,
    body: TextSourceRequest,
    db: AsyncSession = Depends(get_db),
):
    """Add a plain-text source (pasted email, notes, etc.)."""
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    # Get next sort order
    count_stmt = select(func.count(DealSource.id)).where(DealSource.proposal_id == deal_id)
    count_row = await db.execute(count_stmt)
    sort_order = count_row.scalar() or 0

    source = DealSource(
        proposal_id=deal_id,
        source_type="text",
        file_type=None,
        original_name="Pasted text",
        display_name=body.display_name,
        content_text=body.content,
        status="ready",
        sort_order=sort_order,
        metadata_={"char_count": len(body.content)},
    )
    db.add(source)
    await db.commit()
    await db.refresh(source)

    return {
        "source_id": source.id,
        "status": "ready",
        "display_name": source.display_name,
    }


@router.post("/api/deals/{deal_id}/sources/link")
async def add_link_source(
    deal_id: str,
    body: LinkSourceRequest,
    db: AsyncSession = Depends(get_db),
):
    """Add a link source (URL to fetch and extract text from)."""
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    # Get next sort order
    count_stmt = select(func.count(DealSource.id)).where(DealSource.proposal_id == deal_id)
    count_row = await db.execute(count_stmt)
    sort_order = count_row.scalar() or 0

    source = DealSource(
        proposal_id=deal_id,
        source_type="link",
        file_type=None,
        original_name=body.url,
        display_name=body.display_name or body.url[:80],
        status="processing",
        sort_order=sort_order,
        metadata_={"url": body.url},
    )
    db.add(source)
    await db.commit()
    await db.refresh(source)

    # Process link in background
    asyncio.create_task(_process_link_source(source.id, body.url))

    return {
        "source_id": source.id,
        "status": "processing",
        "display_name": source.display_name,
    }


@router.get("/api/deals/{deal_id}/sources")
async def list_sources(
    deal_id: str,
    db: AsyncSession = Depends(get_db),
):
    """List all sources for a deal, ordered by sort_order."""
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    stmt = (
        select(DealSource)
        .where(DealSource.proposal_id == deal_id)
        .order_by(DealSource.sort_order, DealSource.id)
    )
    rows = await db.execute(stmt)
    sources = rows.scalars().all()

    return {
        "deal_id": deal_id,
        "deal_stage": proposal.deal_stage,
        "client_name": proposal.client_name,
        "project_name": proposal.project_name,
        "sources": [
            {
                "id": s.id,
                "source_type": s.source_type,
                "file_type": s.file_type,
                "original_name": s.original_name,
                "display_name": s.display_name,
                "status": s.status,
                "error_message": s.error_message,
                "preview": (s.content_text or "")[:200],
                "char_count": len(s.content_text or ""),
                "sort_order": s.sort_order,
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in sources
        ],
    }


@router.delete("/api/deals/{deal_id}/sources/{source_id}")
async def delete_source(
    deal_id: str,
    source_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Remove a source from a deal."""
    stmt = select(DealSource).where(
        DealSource.id == source_id,
        DealSource.proposal_id == deal_id,
    )
    row = await db.execute(stmt)
    source = row.scalar_one_or_none()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found")

    await db.delete(source)
    await db.commit()

    return {"status": "deleted", "source_id": source_id}


@router.patch("/api/deals/{deal_id}/sources/{source_id}")
async def update_source(
    deal_id: str,
    source_id: str,
    body: UpdateSourceRequest,
    db: AsyncSession = Depends(get_db),
):
    """Update a source's display name or sort order."""
    stmt = select(DealSource).where(
        DealSource.id == source_id,
        DealSource.proposal_id == deal_id,
    )
    row = await db.execute(stmt)
    source = row.scalar_one_or_none()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found")

    if body.display_name is not None:
        source.display_name = body.display_name
    if body.sort_order is not None:
        source.sort_order = body.sort_order

    await db.commit()

    return {"status": "updated", "source_id": source_id}


@router.get("/api/deals/{deal_id}/sources/{source_id}/status")
async def source_status(deal_id: str, source_id: str, db: AsyncSession = Depends(get_db)):
    """Get processing status for a single source."""
    stmt = select(DealSource).where(
        DealSource.id == source_id,
        DealSource.proposal_id == deal_id,
    )
    row = await db.execute(stmt)
    source = row.scalar_one_or_none()
    if not source:
        raise HTTPException(status_code=404, detail="Source not found")

    return {
        "source_id": source.id,
        "status": source.status,
        "error_message": source.error_message,
        "char_count": len(source.content_text or ""),
        "preview": (source.content_text or "")[:200],
    }


@router.post("/api/deals/{deal_id}/pre-check")
async def pre_check_deal(
    deal_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Quick LLM scan of sources to detect if budget and timeline info exists."""
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    # Gather all ready sources' content_text
    stmt = (
        select(DealSource)
        .where(DealSource.proposal_id == deal_id, DealSource.status == "ready")
        .order_by(DealSource.sort_order, DealSource.id)
    )
    rows = await db.execute(stmt)
    sources = rows.scalars().all()

    if not sources:
        raise HTTPException(status_code=400, detail="No ready sources to scan.")

    receipt = await db.scalar(select(LeadReceipt).where(LeadReceipt.proposal_id == deal_id))
    context = {"services": profile()["services"], "service": receipt.service if receipt else ""}
    if proposal.budget_high and proposal.timeline_weeks_high:
        return {**context, "budget_detected": True, "timeline_detected": True,
                "budget_amount_low": proposal.budget_low, "budget_amount_high": proposal.budget_high,
                "timeline_weeks_low": proposal.timeline_weeks_low, "timeline_weeks_high": proposal.timeline_weeks_high,
                "budget_text": None, "timeline_text": None}

    # Combine source text (first 8000 chars — enough for budget/timeline detection)
    combined = "\n\n".join(
        f"[{s.display_name}]\n{s.content_text or ''}" for s in sources
    )[:8000]

    system_prompt = (
        "You are a presales analyst. Scan the following RFP/project sources and extract budget and timeline information.\n"
        "Return ONLY valid JSON with these exact keys:\n"
        "{\n"
        '  "budget_detected": true/false,\n'
        '  "budget_amount_low": <number in USD or null>,\n'
        '  "budget_amount_high": <number in USD or null>,\n'
        '  "budget_text": "<exact quote from source or null>",\n'
        '  "timeline_detected": true/false,\n'
        '  "timeline_weeks_low": <number or null>,\n'
        '  "timeline_weeks_high": <number or null>,\n'
        '  "timeline_text": "<exact quote from source or null>"\n'
        "}\n"
        "If amounts are in other currencies (INR, EUR, etc.), convert to approximate USD.\n"
        "If a single number is given (not a range), use it for both low and high."
    )

    try:
        raw = await call_llm(system_prompt, combined, model=MODEL_FAST, max_tokens=512, json_mode=True)
        result = extract_json(raw)
        if not isinstance(result, dict):
            raise ValueError("Expected pre-check object")
    except Exception as e:
        logger.error("Pre-check LLM call failed: %s", e)
        # Return unknown for both — form will show
        result = {
            "budget_detected": False,
            "budget_amount_low": None,
            "budget_amount_high": None,
            "budget_text": None,
            "timeline_detected": False,
            "timeline_weeks_low": None,
            "timeline_weeks_high": None,
            "timeline_text": None,
        }

    return {
        **context,
        "budget_detected": bool(proposal.budget_high or result.get("budget_detected")),
        "budget_amount_low": proposal.budget_low if proposal.budget_high else result.get("budget_amount_low"),
        "budget_amount_high": proposal.budget_high if proposal.budget_high else result.get("budget_amount_high"),
        "budget_text": result.get("budget_text"),
        "timeline_detected": bool(proposal.timeline_weeks_high or result.get("timeline_detected")),
        "timeline_weeks_low": proposal.timeline_weeks_low if proposal.timeline_weeks_high else result.get("timeline_weeks_low"),
        "timeline_weeks_high": proposal.timeline_weeks_high if proposal.timeline_weeks_high else result.get("timeline_weeks_high"),
        "timeline_text": result.get("timeline_text"),
    }


@router.post("/api/deals/{deal_id}/set-constraints")
async def set_deal_constraints(
    deal_id: str,
    body: DealConstraints,
    db: AsyncSession = Depends(get_db),
):
    """Save user-provided budget/timeline constraints to the Proposal."""
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    if is_running(deal_id):
        raise HTTPException(409, "Analysis in progress")
    for name in body.model_fields_set:
        setattr(proposal, name, getattr(body, name))
    for low, high in ((proposal.budget_low, proposal.budget_high),
                      (proposal.timeline_weeks_low, proposal.timeline_weeks_high)):
        if low and high and low > high:
            raise HTTPException(422, "Minimum exceeds maximum")
    await db.commit()

    return {
        "status": "saved",
        "budget_low": proposal.budget_low,
        "budget_high": proposal.budget_high,
        "timeline_weeks_low": proposal.timeline_weeks_low,
        "timeline_weeks_high": proposal.timeline_weeks_high,
    }


@router.post("/api/deals/{deal_id}/analyze")
async def start_deal_analysis(
    deal_id: str,
    body: ReviewRequest | None = None,
    db: AsyncSession = Depends(get_db),
):
    """Combine all ready sources into a single context and start War Room analysis."""
    stmt = select(Proposal).where(Proposal.id == deal_id)
    row = await db.execute(stmt)
    proposal = row.scalar_one_or_none()
    if not proposal:
        raise HTTPException(status_code=404, detail="Deal not found")

    # Gather all ready sources
    stmt = (
        select(DealSource)
        .where(DealSource.proposal_id == deal_id, DealSource.status == "ready")
        .order_by(DealSource.sort_order, DealSource.id)
    )
    rows = await db.execute(stmt)
    sources = rows.scalars().all()

    if not sources:
        raise HTTPException(status_code=400, detail="No ready sources. Upload at least one document.")

    if is_running(deal_id):
        raise HTTPException(409, "Analysis in progress")
    if len(" ".join((s.content_text or "").strip() for s in sources).strip()) < 20:
        raise HTTPException(422, "Add a project brief of at least 20 characters")
    body = body or ReviewRequest()
    review = await assess(db, proposal, sources, body.service)
    needs_review = review["decision"] != "Ready for analysis"
    if needs_review and body.review_id != review["review_id"]:
        return {"status": "review_required", "qualification": review}

    receipt = await db.scalar(select(LeadReceipt).where(LeadReceipt.proposal_id == deal_id))
    if receipt is None:
        receipt = LeadReceipt(key=deal_id, proposal_id=deal_id, source="manual",
                              external_id=deal_id, fingerprint="")
        db.add(receipt)
    receipt.service = review["service"]
    receipt.review = {**review, "override": needs_review}

    # Combine all sources into a single context document
    combined_sections = []
    for i, src in enumerate(sources, 1):
        label = src.display_name or src.original_name or f"Source {i}"
        source_type_label = src.original_name or src.source_type
        header = f"=== SOURCE {i}: {label} ({source_type_label}) ==="
        combined_sections.append(f"{header}\n{src.content_text or ''}")

    combined_text = "\n\n".join(combined_sections)

    # Update the proposal with the combined text
    proposal.rfp_text = combined_text
    proposal.rfp_pages = []  # multi-source doesn't have page numbers
    proposal.status = "parsed"
    proposal.deal_stage = "analyzing"
    await db.commit()

    return {
        "session_id": proposal.id,
        "status": "ready_to_analyze",
        "source_count": len(sources),
        "total_chars": len(combined_text),
    }


# ─── Background Processing ───────────────────────────────────────────────────


async def _process_file_source(source_id: str, file_path: str, ext: str, content: bytes):
    """Background task: parse a file source and update DB."""
    try:
        if ext in IMAGE_EXTENSIONS:
            text = await _ocr_image(content, ext)
        else:
            result = await parse_document(file_path)
            text = result["raw_text"]

        async with async_session() as db:
            stmt = select(DealSource).where(DealSource.id == source_id)
            row = await db.execute(stmt)
            source = row.scalar_one()
            source.content_text = text
            source.status = "ready"
            # Store page count for documents
            if ext == ".pdf":
                import pymupdf
                doc = pymupdf.open(file_path)
                source.metadata_ = {**(source.metadata_ or {}), "page_count": len(doc)}
                doc.close()
            await db.commit()

        logger.info("Source %s processed: %d chars extracted", source_id, len(text))

    except Exception as e:
        logger.error("Source %s processing failed: %s", source_id, e)
        async with async_session() as db:
            stmt = select(DealSource).where(DealSource.id == source_id)
            row = await db.execute(stmt)
            source = row.scalar_one()
            source.status = "error"
            source.error_message = str(e)[:500]
            await db.commit()


async def _ocr_image(content: bytes, ext: str) -> str:
    """Extract text from an image using GPT-4o vision."""
    from services.agents._llm import call_llm_vision

    image_b64 = base64.b64encode(content).decode("utf-8")
    mime_type = MIME_MAP.get(ext, "image/png")

    prompt = (
        "Extract ALL text and information from this image. "
        "This is likely a screenshot of a conversation, email, document, "
        "meeting notes, or whiteboard. Preserve the structure, names, dates, "
        "and every detail. If it's a chat/message screenshot, format as: "
        "[Sender]: Message. If it's a table or spreadsheet, preserve the "
        "column structure."
    )

    text = await call_llm_vision(prompt, image_b64, mime_type=mime_type)
    return text


async def _process_link_source(source_id: str, url: str):
    """Background task: fetch a URL and extract text."""
    import httpx

    try:
        async with httpx.AsyncClient(timeout=30, follow_redirects=True) as client:
            resp = await client.get(url, headers={"User-Agent": "DealRoom.ai/1.0"})
            resp.raise_for_status()
            content_type = resp.headers.get("content-type", "")

            if "html" in content_type:
                # Basic HTML text extraction
                text = _extract_text_from_html(resp.text)
            else:
                text = resp.text

        async with async_session() as db:
            stmt = select(DealSource).where(DealSource.id == source_id)
            row = await db.execute(stmt)
            source = row.scalar_one()
            source.content_text = text
            source.status = "ready"
            await db.commit()

        logger.info("Link source %s processed: %d chars", source_id, len(text))

    except Exception as e:
        logger.error("Link source %s failed: %s", source_id, e)
        async with async_session() as db:
            stmt = select(DealSource).where(DealSource.id == source_id)
            row = await db.execute(stmt)
            source = row.scalar_one()
            source.status = "error"
            source.error_message = str(e)[:500]
            await db.commit()


def _extract_text_from_html(html: str) -> str:
    """Basic HTML to text conversion — strip tags, keep structure."""
    import re

    # Remove script and style tags
    text = re.sub(r"<script[^>]*>.*?</script>", "", html, flags=re.DOTALL | re.IGNORECASE)
    text = re.sub(r"<style[^>]*>.*?</style>", "", text, flags=re.DOTALL | re.IGNORECASE)
    # Convert block-level tags to newlines
    text = re.sub(r"<(?:br|p|div|h[1-6]|li|tr)[^>]*>", "\n", text, flags=re.IGNORECASE)
    # Strip remaining tags
    text = re.sub(r"<[^>]+>", "", text)
    # Decode HTML entities
    import html as html_module
    text = html_module.unescape(text)
    # Clean up whitespace
    lines = [line.strip() for line in text.split("\n")]
    text = "\n".join(line for line in lines if line)
    return text


def _auto_display_name(filename: str) -> str:
    """Generate a clean display name from a filename."""
    stem = os.path.splitext(filename)[0]
    # Replace common separators with spaces
    name = stem.replace("_", " ").replace("-", " ")
    # Title case
    return name.title()
