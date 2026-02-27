from fastapi import APIRouter

router = APIRouter()


@router.get("/api/p/{slug}")
async def get_proposal(slug: str):
    """Get full Living Proposal data."""
    return {"status": "not_implemented"}


@router.post("/api/p/{slug}/toggle")
async def toggle_feature(slug: str):
    """Toggle a feature on/off."""
    return {"status": "not_implemented"}


@router.post("/api/p/{slug}/discuss")
async def discuss(slug: str):
    """Client asks AI a question."""
    return {"status": "not_implemented"}


@router.get("/api/p/{slug}/prototype")
async def get_prototype(slug: str):
    """Get prototype configuration."""
    return {"status": "not_implemented"}
