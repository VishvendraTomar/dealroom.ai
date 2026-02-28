import asyncio
import hashlib
import json
import os
import uuid

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile, File
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from config import UPLOADS_DIR
from models.database import Proposal, get_db, async_session
from services.parser import parse_document

router = APIRouter()

# In-memory store for parse progress per session.
# Each value is a list of dicts that the SSE generator reads from.
_parse_progress: dict[str, list[dict]] = {}

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".xlsx", ".xls"}


@router.post("/api/upload")
async def upload_rfp(
    file: UploadFile = File(...),
    force_new: str = Form(""),
    db: AsyncSession = Depends(get_db),
):
    """Upload an RFP document, save to disk, create proposal, start parsing."""
    filename = file.filename or "unknown"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    # Ensure uploads directory exists
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    # Read content and compute hash (first 4000 bytes for speed)
    content = await file.read()
    content_hash = hashlib.sha256(content[:4000]).hexdigest()[:16]

    # ── Dedup check: filename (case-insensitive) OR content hash ──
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
        existing = row.scalar_one_or_none()

    if existing:
        if existing.status in ("draft", "parsing", "analyzing", "analyzed"):
            # Stale/in-progress — reuse this proposal, restart parsing
            existing.status = "parsing"
            existing.rfp_filename = filename
            existing.content_hash = content_hash
            existing.rfp_text = ""
            existing.rfp_pages = []
            existing.living_proposal_data = None
            existing.selected_strategy = None
            await db.commit()

            session_id = existing.id
            unique_name = f"{uuid.uuid4().hex}{ext}"
            dest = UPLOADS_DIR / unique_name
            dest.write_bytes(content)

            _parse_progress[session_id] = []
            asyncio.create_task(_run_parsing(session_id, str(dest), filename))

            return {
                "session_id": session_id,
                "filename": filename,
                "status": "reused",
            }
        else:
            # Ready/shared — return duplicate info so frontend can ask user
            return {
                "status": "duplicate",
                "existing_id": existing.id,
                "existing_slug": existing.slug,
                "existing_status": existing.status,
                "existing_name": existing.client_name or filename,
                "filename": filename,
            }

    # Save file with unique name
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOADS_DIR / unique_name
    dest.write_bytes(content)

    # Create proposal record
    proposal = Proposal(
        rfp_filename=filename,
        content_hash=content_hash,
        status="parsing",
    )
    db.add(proposal)
    await db.commit()
    await db.refresh(proposal)

    session_id = proposal.id

    # Initialise progress stream
    _parse_progress[session_id] = []

    # Fire off background parsing
    asyncio.create_task(_run_parsing(session_id, str(dest), filename))

    return {
        "session_id": session_id,
        "filename": filename,
        "status": "parsing",
    }


async def _run_parsing(session_id: str, file_path: str, filename: str):
    """Background task: parse document page-by-page, push events."""
    progress = _parse_progress[session_id]

    try:
        # Starting event
        progress.append({
            "event": "parse_start",
            "filename": filename,
            "status": "Starting document parser...",
        })

        result = await parse_document(file_path)
        pages = result["pages"]
        total_pages = len(pages)

        # Page-by-page progress
        for i, page in enumerate(pages, 1):
            progress.append({
                "event": "page_parsed",
                "page_num": page["page_num"],
                "pages_parsed": i,
                "total_pages": total_pages,
                "preview": page["text"][:200],
                "status": f"Parsed page {i} of {total_pages}",
            })
            # Small delay so the frontend can show incremental progress
            await asyncio.sleep(0.15)

        # Persist to database
        async with async_session() as db:
            stmt = select(Proposal).where(Proposal.id == session_id)
            row = await db.execute(stmt)
            proposal = row.scalar_one()
            proposal.rfp_text = result["raw_text"]
            proposal.rfp_pages = pages
            proposal.status = "parsed"
            await db.commit()

        # Done event
        progress.append({
            "event": "parse_complete",
            "total_pages": total_pages,
            "total_chars": len(result["raw_text"]),
            "status": "Parsing complete",
        })

    except Exception as e:
        progress.append({
            "event": "parse_error",
            "error": str(e),
            "status": "Parsing failed",
        })


@router.get("/api/session/{session_id}/parse-status")
async def parse_status(session_id: str):
    """SSE endpoint — streams parsing progress events for the given session."""

    async def event_generator():
        sent = 0
        # Wait up to 30 s for events to appear (in case parsing hasn't started yet)
        max_empty_ticks = 300
        empty_ticks = 0

        while True:
            events = _parse_progress.get(session_id, [])

            while sent < len(events):
                evt = events[sent]
                yield {"data": json.dumps(evt)}
                sent += 1
                empty_ticks = 0  # reset timeout counter

                # Terminal events — stop streaming
                if evt.get("event") in ("parse_complete", "parse_error"):
                    _parse_progress.pop(session_id, None)
                    return

            empty_ticks += 1
            if empty_ticks >= max_empty_ticks:
                # Timed out waiting for parsing to produce events
                yield {"data": json.dumps({"event": "parse_error", "error": "Timeout waiting for parser", "status": "Parsing timed out"})}
                _parse_progress.pop(session_id, None)
                return

            await asyncio.sleep(0.1)

    return EventSourceResponse(event_generator())
