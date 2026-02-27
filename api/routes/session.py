from fastapi import APIRouter

router = APIRouter()


@router.post("/api/session/{session_id}/start-analysis")
async def start_analysis(session_id: str):
    """Start the agent analysis pipeline."""
    return {"status": "not_implemented"}


@router.get("/api/session/{session_id}/stream")
async def stream_analysis(session_id: str):
    """SSE: stream agent debate events."""
    return {"status": "not_implemented"}


@router.post("/api/session/{session_id}/intervene")
async def intervene(session_id: str):
    """Submit a preset intervention."""
    return {"status": "not_implemented"}


@router.post("/api/session/{session_id}/ask-back")
async def ask_back(session_id: str):
    """Answer an agent's ambiguity question."""
    return {"status": "not_implemented"}


@router.get("/api/session/{session_id}/intel")
async def get_intel(session_id: str):
    """Get client intelligence brief."""
    return {"status": "not_implemented"}
