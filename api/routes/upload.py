from fastapi import APIRouter, UploadFile, File

router = APIRouter()


@router.post("/api/upload")
async def upload_rfp(file: UploadFile = File(...)):
    """Upload an RFP document (PDF, DOCX, XLSX, email)."""
    return {"status": "not_implemented"}


@router.get("/api/session/{session_id}/parse-status")
async def parse_status(session_id: str):
    """SSE: stream parsing progress."""
    return {"status": "not_implemented"}
