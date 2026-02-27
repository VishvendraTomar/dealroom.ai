from fastapi import APIRouter, WebSocket

router = APIRouter()


@router.websocket("/ws/proposal/{slug}/client")
async def client_ws(websocket: WebSocket, slug: str):
    """WebSocket: client channel for real-time updates."""
    await websocket.accept()
    await websocket.send_json({"status": "connected", "channel": "client"})
    await websocket.close()


@router.websocket("/ws/proposal/{slug}/team")
async def team_ws(websocket: WebSocket, slug: str):
    """WebSocket: presales team channel for live analytics."""
    await websocket.accept()
    await websocket.send_json({"status": "connected", "channel": "team"})
    await websocket.close()
