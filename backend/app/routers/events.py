from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.db import events_collection, stage_messages_collection
import uuid
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .notifications import publish_notification

router = APIRouter()

ADMIN_TOKEN = "caseily-admin-token-2024"
security = HTTPBearer(auto_error=False)

def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True

class EventBase(BaseModel):
    title: str
    description: str
    date: str
    time: str
    location: str
    video_url: Optional[str] = None
    banner_url: Optional[str] = None

class EventCreate(EventBase):
    pass

class EventResponse(EventBase):
    id: str
    created_at: str

@router.get("/events", response_model=List[EventResponse])
async def get_events():
    if events_collection is None:
        return []
    cursor = events_collection.find().sort("created_at", -1)
    events = []
    for doc in cursor:
        events.append(
            EventResponse(
                id=doc.get("id"),
                title=doc.get("title", ""),
                description=doc.get("description", ""),
                date=doc.get("date", ""),
                time=doc.get("time", ""),
                location=doc.get("location", ""),
                video_url=doc.get("video_url"),
                banner_url=doc.get("banner_url"),
                created_at=doc.get("created_at", "")
            )
        )
    return events

@router.post("/admin/events", response_model=EventResponse)
async def create_event(event: EventCreate, _=Depends(_require_admin)):
    if events_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    event_id = str(uuid.uuid4())[:8]
    new_event = {
        "id": event_id,
        "title": event.title,
        "description": event.description,
        "date": event.date,
        "time": event.time,
        "location": event.location,
        "video_url": event.video_url,
        "banner_url": event.banner_url,
        "created_at": datetime.now().isoformat()
    }
    events_collection.insert_one(new_event)
    publish_notification(
        title="New Live Stage Event",
        text=f"{event.title} • {event.date}".strip(" •"),
        category="event",
        route="/explore",
        thumbnail=event.banner_url or None,
        actor="CASEILY Stage",
        icon="🎙️",
    )
    return EventResponse(**new_event)

@router.delete("/admin/events/{event_id}")
async def delete_event(event_id: str, _=Depends(_require_admin)):
    if events_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
    result = events_collection.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"success": True}

class StageMessage(BaseModel):
    author: str
    content: str
    author_emoji: Optional[str] = "😎"

STAGE_REACTIONS_FALLBACK: dict[str, dict[str, int]] = {}
STAGE_STATUS_FALLBACK: dict[str, object] = {"is_open": False, "updated_at": None}


def _get_stage_status_doc() -> dict:
    if stage_messages_collection is not None:
        try:
            doc = stage_messages_collection.find_one({"id": "stage_config"}, {"_id": 0})
            if doc:
                return {"is_open": bool(doc.get("is_open", False)), "updated_at": doc.get("updated_at")}
        except Exception:
            pass
    return dict(STAGE_STATUS_FALLBACK)


@router.get("/stage/status")
async def get_stage_status():
    """Return whether Admin currently has Open Mic Stage open or closed."""
    return _get_stage_status_doc()


@router.post("/admin/stage/status")
async def set_stage_status(payload: dict, _=Depends(_require_admin)):
    """Admin-only control to open or close the Open Mic Stage."""
    is_open = bool(payload.get("is_open", False))
    now_iso = datetime.utcnow().isoformat() + "Z"
    STAGE_STATUS_FALLBACK["is_open"] = is_open
    STAGE_STATUS_FALLBACK["updated_at"] = now_iso

    if stage_messages_collection is not None:
        try:
            stage_messages_collection.update_one(
                {"id": "stage_config"},
                {"$set": {"id": "stage_config", "is_open": is_open, "updated_at": now_iso}},
                upsert=True,
            )
        except Exception:
            pass

    if is_open:
        publish_notification(
            title="🎙️ Open Mic Stage is Live!",
            text="Admin opened the Stage — tap to join & chat now!",
            category="event",
            route="/explore",
            actor="CASEILYplus+",
            icon="🎙️",
        )
    return {"success": True, "is_open": is_open, "updated_at": now_iso}


@router.delete("/admin/events/{event_id}/messages")
async def clear_stage_messages(event_id: str, _=Depends(_require_admin)):
    """Admin action to clear all chat messages in a Stage room."""
    deleted_count = 0
    if stage_messages_collection is not None:
        try:
            res = stage_messages_collection.delete_many({"event_id": event_id, "id": {"$not": {"$regex": "^reactions_|^stage_config$"}}})
            deleted_count = res.deleted_count
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Failed to clear chat: {exc}")
    return {"success": True, "deleted_count": deleted_count}


@router.get("/events/{event_id}/messages")
async def get_stage_messages(event_id: str):
    if stage_messages_collection is None:
        return {"messages": []}
    cursor = stage_messages_collection.find({"event_id": event_id}).sort("created_at", 1)
    messages = []
    for doc in cursor:
        messages.append({
            "id": doc.get("id"),
            "author": doc.get("author"),
            "author_emoji": doc.get("author_emoji", "😎"),
            "content": doc.get("content"),
            "created_at": doc.get("created_at")
        })
    return {"messages": messages}

@router.post("/events/{event_id}/messages")
async def add_stage_message(event_id: str, message: StageMessage):
    if stage_messages_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
    stage_state = _get_stage_status_doc()
    if not stage_state.get("is_open", False):
        raise HTTPException(status_code=403, detail="Open Mic Stage is currently closed by admin")
    msg_id = str(uuid.uuid4())[:8]
    new_msg = {
        "id": msg_id,
        "event_id": event_id,
        "author": message.author,
        "author_emoji": (message.author_emoji or "😎")[:8],
        "content": message.content,
        "created_at": datetime.now().isoformat()
    }
    stage_messages_collection.insert_one(new_msg)
    new_msg.pop("_id", None)
    return new_msg


@router.get("/events/{event_id}/reactions")
async def get_stage_reactions(event_id: str):
    base = {"🔥": 0, "❤️": 0, "👏": 0, "🙌": 0, "🎉": 0}
    if stage_messages_collection is not None:
        try:
            doc = stage_messages_collection.find_one({"id": f"reactions_{event_id}"})
            if doc and isinstance(doc.get("counts"), dict):
                return {"reactions": {**base, **doc["counts"]}}
        except Exception:
            pass
    return {"reactions": STAGE_REACTIONS_FALLBACK.get(event_id, base)}


@router.post("/events/{event_id}/react")
async def react_on_stage(event_id: str, payload: dict):
    emoji = str(payload.get("emoji") or "🔥")[:8]
    base = {"🔥": 0, "❤️": 0, "👏": 0, "🙌": 0, "🎉": 0}
    if emoji not in base:
        emoji = "🔥"
    if stage_messages_collection is not None:
        try:
            stage_messages_collection.update_one(
                {"id": f"reactions_{event_id}"},
                {"$inc": {f"counts.{emoji}": 1}},
                upsert=True,
            )
            doc = stage_messages_collection.find_one({"id": f"reactions_{event_id}"})
            return {"reactions": {**base, **(doc.get("counts") if doc else {})}}
        except Exception:
            pass
    counts = STAGE_REACTIONS_FALLBACK.setdefault(event_id, dict(base))
    counts[emoji] = counts.get(emoji, 0) + 1
    return {"reactions": counts}
