from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Request, HTTPException
import json
import time

router = APIRouter(prefix="/api/games", tags=["games"])


class ConnectionManager:
    def __init__(self):
        # room_code -> { "clients": [ws1, ws2], "state": {}, "actions": [], "seq": 0, "players": {} }
        self.rooms = {}

    def _ensure_room(self, room_code: str):
        if room_code not in self.rooms:
            self.rooms[room_code] = {
                "clients": [],
                "state": {},
                "actions": [],
                "seq": 0,
                "players": {},
            }
        return self.rooms[room_code]

    async def connect(self, websocket: WebSocket, room_code: str):
        await websocket.accept()
        room = self._ensure_room(room_code)
        if len(room["clients"]) >= 2:
            await websocket.send_json({"type": "error", "message": "Room is full"})
            await websocket.close()
            return False

        room["clients"].append(websocket)
        return True

    def disconnect(self, websocket: WebSocket, room_code: str):
        if room_code in self.rooms:
            if websocket in self.rooms[room_code]["clients"]:
                self.rooms[room_code]["clients"].remove(websocket)
            if not self.rooms[room_code]["clients"] and not self.rooms[room_code]["players"]:
                del self.rooms[room_code]

    async def broadcast(self, room_code: str, message: dict):
        if room_code in self.rooms:
            for client in list(self.rooms[room_code]["clients"]):
                try:
                    await client.send_json(message)
                except Exception:
                    pass


manager = ConnectionManager()


def _prune_stale_http_players(room: dict):
    now = time.time()
    stale = [p for p, ts in room["players"].items() if now - ts > 60]
    for p in stale:
        del room["players"][p]


@router.post("/rooms/{room_code}/join")
async def join_http_room(room_code: str, request: Request):
    """HTTP fallback/mirror for room invite & sync (works even where WebSockets are restricted)."""
    body = {}
    try:
        body = await request.json()
    except Exception:
        pass
    preferred = body.get("player")
    room = manager._ensure_room(room_code)
    _prune_stale_http_players(room)

    now = time.time()
    if preferred in (1, 2) and (preferred in room["players"] or len(room["players"]) < 2):
        player_num = int(preferred)
    elif 1 not in room["players"]:
        player_num = 1
    elif 2 not in room["players"]:
        player_num = 2
    else:
        raise HTTPException(status_code=409, detail="Room is full")

    room["players"][player_num] = now
    count = max(len(room["players"]), len(room["clients"]))
    await manager.broadcast(room_code, {"type": "player_joined", "count": count})
    return {
        "player": player_num,
        "count": count,
        "seq": room["seq"],
        "actions": room["actions"][-50:],
    }


@router.get("/rooms/{room_code}/poll")
async def poll_http_room(room_code: str, since: int = 0, player: int = 1):
    room = manager._ensure_room(room_code)
    _prune_stale_http_players(room)
    if player in (1, 2):
        room["players"][player] = time.time()
    count = max(len(room["players"]), len(room["clients"]))
    fresh = [a for a in room["actions"] if a["seq"] > since]
    return {"count": count, "seq": room["seq"], "actions": fresh}


@router.post("/rooms/{room_code}/action")
async def post_http_action(room_code: str, request: Request):
    data = await request.json()
    sender = int(data.get("sender") or 1)
    action = data.get("action")
    room = manager._ensure_room(room_code)
    room["seq"] += 1
    entry = {"seq": room["seq"], "sender": sender, "action": action}
    room["actions"].append(entry)
    if len(room["actions"]) > 100:
        room["actions"] = room["actions"][-100:]
    await manager.broadcast(room_code, {"type": "action", "action": action, "sender": sender, "seq": room["seq"]})
    return {"ok": True, "seq": room["seq"]}


@router.post("/rooms/{room_code}/leave")
async def leave_http_room(room_code: str, request: Request):
    body = {}
    try:
        body = await request.json()
    except Exception:
        pass
    player = body.get("player")
    room = manager.rooms.get(room_code)
    if room and player in room["players"]:
        del room["players"][player]
        remaining = max(len(room["players"]), len(room["clients"]))
        await manager.broadcast(room_code, {"type": "player_left", "count": remaining})
        if remaining == 0:
            manager.rooms.pop(room_code, None)
    return {"ok": True}


@router.websocket("/ws/{room_code}")
async def websocket_endpoint(websocket: WebSocket, room_code: str):
    connected = await manager.connect(websocket, room_code)
    if not connected:
        return

    room = manager.rooms[room_code]
    clients_count = max(len(room["clients"]), len(room["players"]))
    player_num = len(room["clients"])  # 1 for host, 2 for guest

    await websocket.send_json({
        "type": "init",
        "player": player_num,
        "state": room["state"],
    })
    await manager.broadcast(room_code, {"type": "player_joined", "count": clients_count})

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            msg_type = message.get("type")
            if msg_type == "state_update":
                room["state"] = message.get("state")
                await manager.broadcast(room_code, {
                    "type": "state_update",
                    "state": room["state"],
                    "sender": player_num,
                })
            elif msg_type == "action":
                room["seq"] += 1
                entry = {"seq": room["seq"], "sender": player_num, "action": message.get("action")}
                room["actions"].append(entry)
                if len(room["actions"]) > 100:
                    room["actions"] = room["actions"][-100:]
                await manager.broadcast(room_code, {
                    "type": "action",
                    "action": message.get("action"),
                    "sender": player_num,
                    "seq": room["seq"],
                })
    except WebSocketDisconnect:
        manager.disconnect(websocket, room_code)
        rem_room = manager.rooms.get(room_code)
        remaining = max(len(rem_room["clients"]), len(rem_room["players"])) if rem_room else 0
        await manager.broadcast(room_code, {"type": "player_left", "count": remaining})
