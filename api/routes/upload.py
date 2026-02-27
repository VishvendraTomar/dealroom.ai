import asyncio
import json
import os
import uuid

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile, File
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from config import UPLOADS_DIR
from models.database import Client, Proposal, get_db, async_session
from services.parser import parse_document

router = APIRouter()

# In-memory store for parse progress per session.
# Each value is a list of dicts that the SSE generator reads from.
_parse_progress: dict[str, list[dict]] = {}

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".xlsx", ".xls"}


@router.post("/api/upload")
async def upload_rfp(
    file: UploadFile = File(...),
    client_id: str | None = Form(default=None),
    db: AsyncSession = Depends(get_db),
):
    """Upload an RFP document, save to disk, create proposal, start parsing.

    Optionally link to a client by providing client_id.
    """
    filename = file.filename or "unknown"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    # Validate client_id if provided
    if client_id:
        stmt = select(Client).where(Client.id == client_id)
        result = await db.execute(stmt)
        client = result.scalar_one_or_none()
        if not client:
            raise HTTPException(status_code=400, detail="Invalid client_id")

    # Ensure uploads directory exists
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    # Save file with unique name
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOADS_DIR / unique_name
    content = await file.read()
    dest.write_bytes(content)

    # Create proposal record
    proposal = Proposal(
        rfp_filename=filename,
        status="parsing",
        client_id=client_id,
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
        "client_id": client_id,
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
