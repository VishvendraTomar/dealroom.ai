import asyncio
import hashlib
import json
import logging
import os
import uuid

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile, File
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from config import UPLOADS_DIR
from models.database import Proposal, get_db, async_session
from services.parser import parse_document

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory store for parse progress per session.
_parse_progress: dict[str, list[dict]] = {}

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".xlsx", ".xls"}


@router.post("/api/upload")
async def upload_rfp(
    file: UploadFile = File(...),
    force_new: str = Form(""),
    db: AsyncSession = Depends(get_db),
):
    """Upload an RFP document, save to disk, parse SYNCHRONOUSLY, create proposal."""
    filename = file.filename or "unknown"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    content = await file.read()
    content_hash = hashlib.sha256(content[:4000]).hexdigest()[:16]

    # Save file
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOADS_DIR / unique_name
    dest.write_bytes(content)

    # ── Parse document SYNCHRONOUSLY (< 1s for most PDFs) ──
    try:
        result = await parse_document(str(dest))
        rfp_text = result["raw_text"]
        rfp_pages = result["pages"]
        parse_status_val = "parsed"
    except Exception as e:
        logger.error("Document parsing failed: %s", e)
        raise HTTPException(status_code=400, detail=f"Failed to parse document: {e}")

    if not rfp_text or len(rfp_text.strip()) < 20:
        raise HTTPException(
            status_code=400,
            detail="Document appears empty or could not be read. Please try a different file.",
        )

    # ── Dedup check ──
    existing = None
    if force_new != "true":
        filename_lower = filename.strip().lower()
        stmt = select(Proposal).where(
            or_(
                Proposal.rfp_filename.ilike(filename_lower),
                Proposal.content_hash == content_hash,
            )
        ).order_by(Proposal.created_at.desc())
        row = await db.execute(stmt)
        existing = row.scalars().first()

    if existing:
        if existing.status in ("draft", "parsing", "analyzing", "analyzed", "ready"):
            # Reuse this proposal with fresh parse results
            existing.status = parse_status_val
            existing.rfp_filename = filename
            existing.content_hash = content_hash
            existing.rfp_text = rfp_text
            existing.rfp_pages = rfp_pages
            existing.living_proposal_data = None
            existing.selected_strategy = None
            await db.commit()

            # Populate progress events for SSE (instant replay)
            _parse_progress[existing.id] = [
                {"event": "parse_start", "filename": filename, "status": "Parsing..."},
                {
                    "event": "parse_complete",
                    "total_pages": len(rfp_pages),
                    "total_chars": len(rfp_text),
                    "status": "Parsing complete",
                },
            ]

            return {
                "session_id": existing.id,
                "filename": filename,
                "status": "parsed",
                "pages": len(rfp_pages),
                "chars": len(rfp_text),
            }
        else:
            return {
                "status": "duplicate",
                "existing_id": existing.id,
                "existing_slug": existing.slug,
                "existing_status": existing.status,
                "existing_name": existing.client_name or filename,
                "filename": filename,
            }

    # ── Create new proposal with parse results already populated ──
    proposal = Proposal(
        rfp_filename=filename,
        content_hash=content_hash,
        rfp_text=rfp_text,
        rfp_pages=rfp_pages,
        status=parse_status_val,
    )
    db.add(proposal)
    await db.commit()
    await db.refresh(proposal)

    session_id = proposal.id

    # Populate progress events for SSE (instant replay)
    _parse_progress[session_id] = [
        {"event": "parse_start", "filename": filename, "status": "Parsing..."},
        {
            "event": "parse_complete",
            "total_pages": len(rfp_pages),
            "total_chars": len(rfp_text),
            "status": "Parsing complete",
        },
    ]

    return {
        "session_id": session_id,
        "filename": filename,
        "status": "parsed",
        "pages": len(rfp_pages),
        "chars": len(rfp_text),
    }


@router.get("/api/session/{session_id}/parse-status")
async def parse_status(session_id: str):
    """SSE endpoint — streams parsing progress events for the given session."""

    async def event_generator():
        sent = 0
        max_empty_ticks = 300
        empty_ticks = 0

        while True:
            events = _parse_progress.get(session_id, [])

            while sent < len(events):
                evt = events[sent]
                yield {"data": json.dumps(evt)}
                sent += 1
                empty_ticks = 0

                if evt.get("event") in ("parse_complete", "parse_error"):
                    _parse_progress.pop(session_id, None)
                    return

            empty_ticks += 1
            if empty_ticks >= max_empty_ticks:
                yield {"data": json.dumps({"event": "parse_error", "error": "Timeout waiting for parser", "status": "Parsing timed out"})}
                _parse_progress.pop(session_id, None)
                return

            await asyncio.sleep(0.1)

    return EventSourceResponse(event_generator())
