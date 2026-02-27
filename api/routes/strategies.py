from fastapi import APIRouter

router = APIRouter()


@router.get("/api/session/{session_id}/strategies")
async def get_strategies(session_id: str):
    """Get 3 strategies with confidence scores."""
    return {"status": "not_implemented"}


@router.post("/api/session/{session_id}/select-strategy")
async def select_strategy(session_id: str):
    """Select a strategy for the proposal."""
    return {"status": "not_implemented"}


@router.post("/api/session/{session_id}/generate-living")
async def generate_living(session_id: str):
    """Generate the Living Proposal from selected strategy."""
    return {"status": "not_implemented"}
