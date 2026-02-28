import asyncio
import json
from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter()

# ─── Connection Manager ─────────────────────────────────────

# _rooms[slug]["client"] = set of WebSocket connections
# _rooms[slug]["team"]   = set of WebSocket connections
_rooms: dict[str, dict[str, set[WebSocket]]] = defaultdict(
    lambda: {"client": set(), "team": set()}
)


def _now_ts() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M:%S")


async def broadcast_to_team(slug: str, event: dict):
    """Broadcast an event to all 'team' connections for a given proposal slug."""
    if "timestamp" not in event:
        event["timestamp"] = _now_ts()
    payload = json.dumps(event)
    dead: list[WebSocket] = []
    for ws in _rooms[slug]["team"]:
        try:
            await ws.send_text(payload)
        except Exception:
            dead.append(ws)
    for ws in dead:
        _rooms[slug]["team"].discard(ws)


async def broadcast_to_clients(slug: str, event: dict):
    """Broadcast an event to all 'client' connections for a given proposal slug."""
    payload = json.dumps(event)
    dead: list[WebSocket] = []
    for ws in _rooms[slug]["client"]:
        try:
            await ws.send_text(payload)
        except Exception:
            dead.append(ws)
    for ws in dead:
        _rooms[slug]["client"].discard(ws)


def has_client_connections(slug: str) -> bool:
    """Check if any client is currently connected for a proposal."""
    return len(_rooms[slug]["client"]) > 0


# ─── WebSocket Endpoint ────────────────────────────────────

@router.websocket("/ws/proposal/{slug}/{role}")
async def proposal_ws(websocket: WebSocket, slug: str, role: str):
    if role not in ("client", "team"):
        await websocket.close(code=4000, reason="Invalid role")
        return

    await websocket.accept()
    _rooms[slug][role].add(websocket)

    # Notify team when a client connects
    if role == "client":
        await broadcast_to_team(slug, {
            "event": "client_connected",
            "timestamp": _now_ts(),
        })

    # Send current client status to newly connected team members
    if role == "team":
        await websocket.send_text(json.dumps({
            "event": "client_status",
            "online": has_client_connections(slug),
            "timestamp": _now_ts(),
        }))

    try:
        while True:
            text = await websocket.receive_text()
            try:
                msg = json.loads(text)
            except json.JSONDecodeError:
                continue

            event_type = msg.get("event")

            if event_type == "ping":
                # Client heartbeat — forward to team as proof of life
                await broadcast_to_team(slug, {
                    "event": "client_heartbeat",
                    "timestamp": _now_ts(),
                })
            elif event_type == "section_view" and role == "client":
                await broadcast_to_team(slug, {
                    "event": "section_view",
                    "section": msg.get("section", ""),
                    "timestamp": _now_ts(),
                })

    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        _rooms[slug][role].discard(websocket)
        if role == "client":
            await broadcast_to_team(slug, {
                "event": "client_disconnected",
                "timestamp": _now_ts(),
            })
