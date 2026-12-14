import json
import os
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from ..db import screenings_collection
from .notifications import publish_notification

router = APIRouter(prefix="/api", tags=["screenings"])

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "caseily-admin-token-2024")
security = HTTPBearer(auto_error=False)
SCREENINGS_FILE = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "screenings_db.json",
)


def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid admin token")
    return True


def _load_local() -> list[dict]:
    if os.path.exists(SCREENINGS_FILE):
        try:
            with open(SCREENINGS_FILE, "r") as f:
                data = json.load(f)
                if isinstance(data, list):
                    return data
        except Exception:
            pass
    return []


def _save_local(items: list[dict]):
    try:
        with open(SCREENINGS_FILE, "w") as f:
            json.dump(items, f, indent=2)
    except Exception as exc:
        print(f"Screenings local save warning: {exc}")


DEFAULT_REACTIONS = {"🔥": 0, "❤️": 0, "👏": 0, "😂": 0, "😮": 0}


class ScreeningCreate(BaseModel):
    title: str
    video_url: str
    host_name: Optional[str] = "Caseily Host"
    description: Optional[str] = ""


class ScreeningStatusUpdate(BaseModel):
    status: str  # "approved" | "rejected" | "ended"


@router.get("/screenings")
async def get_approved_screenings():
    """Public endpoint returning approved live/active screenings."""
    docs = []
    if screenings_collection is not None:
        try:
            docs = list(
                screenings_collection.find({"status": "approved"}, {"_id": 0}).sort("created_at", -1)
            )
        except Exception:
            docs = []
    if not docs:
        docs = [s for s in _load_local() if s.get("status") == "approved"]
    return {"screenings": docs}


@router.post("/screenings/request")
async def request_screening(payload: ScreeningCreate):
    """Host submits a video link screening request requiring Admin approval."""
    clean_title = (payload.title or "").strip()
    clean_url = (payload.video_url or "").strip()
    clean_host = (payload.host_name or "Caseily Host").strip() or "Caseily Host"
    if not clean_title or not clean_url:
        raise HTTPException(status_code=400, detail="Screening title and video link are required")

    doc = {
        "id": uuid.uuid4().hex[:10],
        "title": clean_title[:120],
        "video_url": clean_url[:600],
        "host_name": clean_host[:80],
        "description": (payload.description or "").strip()[:400],
        "status": "pending",
        "reactions": dict(DEFAULT_REACTIONS),
        "comments": [],
        "created_at": datetime.utcnow().isoformat() + "Z",
    }

    if screenings_collection is not None:
        try:
            screenings_collection.insert_one(dict(doc))
        except Exception as exc:
            print(f"MongoDB screening request error: {exc}")

    items = _load_local()
    items.insert(0, dict(doc))
    _save_local(items)

    return {"success": True, "screening": doc}


@router.get("/admin/screenings")
async def get_admin_screenings(_: bool = Depends(_require_admin)):
    docs = []
    if screenings_collection is not None:
        try:
            docs = list(screenings_collection.find({}, {"_id": 0}).sort("created_at", -1))
        except Exception:
            docs = []
    if not docs:
        docs = _load_local()
    order = {"pending": 0, "approved": 1, "rejected": 2, "ended": 3}
    docs.sort(key=lambda d: order.get(d.get("status", "pending"), 0))
    return {"screenings": docs}


@router.post("/admin/screenings")
async def admin_create_screening(payload: ScreeningCreate, _: bool = Depends(_require_admin)):
    """Admin creates and immediately publishes an approved screening."""
    clean_title = (payload.title or "").strip()
    clean_url = (payload.video_url or "").strip()
    clean_host = (payload.host_name or "CASEILYplus+").strip() or "CASEILYplus+"
    if not clean_title or not clean_url:
        raise HTTPException(status_code=400, detail="Screening title and video link are required")

    now_iso = datetime.utcnow().isoformat() + "Z"
    doc = {
        "id": uuid.uuid4().hex[:10],
        "title": clean_title[:120],
        "video_url": clean_url[:600],
        "host_name": clean_host[:80],
        "description": (payload.description or "").strip()[:400],
        "status": "approved",
        "started_at": now_iso,
        "reactions": dict(DEFAULT_REACTIONS),
        "comments": [],
        "created_at": now_iso,
    }

    if screenings_collection is not None:
        try:
            screenings_collection.insert_one(dict(doc))
        except Exception as exc:
            print(f"MongoDB admin create screening error: {exc}")

    items = _load_local()
    items.insert(0, dict(doc))
    _save_local(items)

    publish_notification(
        title="Live Screening Started",
        text=f"{clean_host} is screening: {clean_title}",
        category="screening",
        route=f"/?screening={doc['id']}",
        actor=clean_host,
        icon="🎬",
    )
    return {"success": True, "screening": doc}


@router.post("/admin/screenings/{screening_id}/status")
async def update_screening_status(
    screening_id: str,
    payload: ScreeningStatusUpdate,
    _: bool = Depends(_require_admin),
):
    if payload.status not in ("approved", "rejected", "ended", "pending"):
        raise HTTPException(status_code=400, detail="Invalid status")

    updated_doc = None
    fields_to_set = {"status": payload.status}
    if payload.status == "approved":
        fields_to_set["started_at"] = datetime.utcnow().isoformat() + "Z"

    if screenings_collection is not None:
        try:
            res = screenings_collection.update_one(
                {"id": screening_id},
                {"$set": fields_to_set},
            )
            if res.matched_count > 0:
                updated_doc = screenings_collection.find_one({"id": screening_id}, {"_id": 0})
        except Exception:
            pass

    items = _load_local()
    for item in items:
        if item.get("id") == screening_id:
            item["status"] = payload.status
            if "started_at" in fields_to_set:
                item["started_at"] = fields_to_set["started_at"]
            if not updated_doc:
                updated_doc = item
    _save_local(items)

    if not updated_doc:
        raise HTTPException(status_code=404, detail="Screening not found")

    if payload.status == "approved":
        publish_notification(
            title="Live Screening Approved",
            text=f"Watch now: {updated_doc.get('title', 'Caseily Screening')}",
            category="screening",
            route=f"/?screening={screening_id}",
            actor=updated_doc.get("host_name", "Host"),
            icon="🎬",
        )

    return {"success": True, "screening": updated_doc}


@router.delete("/admin/screenings/{screening_id}")
async def delete_screening(screening_id: str, _: bool = Depends(_require_admin)):
    deleted = False
    if screenings_collection is not None:
        try:
            res = screenings_collection.delete_one({"id": screening_id})
            if res.deleted_count > 0:
                deleted = True
        except Exception:
            pass

    items = _load_local()
    filtered = [s for s in items if s.get("id") != screening_id]
    if len(filtered) != len(items):
        _save_local(filtered)
        deleted = True

    if not deleted:
        raise HTTPException(status_code=404, detail="Screening not found")
    return {"success": True}


@router.post("/screenings/{screening_id}/comment")
async def add_screening_comment(screening_id: str, request: Request):
    data = await request.json()
    text = (data.get("text") or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Comment cannot be empty")
    author = (data.get("author") or "Viewer").strip() or "Viewer"
    author_emoji = (data.get("author_emoji") or "😎").strip()[:8] or "😎"

    new_comment = {
        "id": uuid.uuid4().hex[:8],
        "author": author[:60],
        "author_emoji": author_emoji,
        "text": text[:400],
        "created_at": datetime.utcnow().isoformat() + "Z",
    }

    found = False
    if screenings_collection is not None:
        try:
            res = screenings_collection.update_one(
                {"id": screening_id},
                {"$push": {"comments": new_comment}},
            )
            if res.matched_count > 0:
                found = True
        except Exception:
            pass

    items = _load_local()
    for item in items:
        if item.get("id") == screening_id:
            item.setdefault("comments", []).append(new_comment)
            found = True
    _save_local(items)

    if not found:
        raise HTTPException(status_code=404, detail="Screening not found")
    return {"success": True, "comment": new_comment}


@router.post("/screenings/{screening_id}/react")
async def react_to_screening(screening_id: str, request: Request):
    data = await request.json()
    emoji = (data.get("emoji") or "🔥").strip()[:8]
    if emoji not in DEFAULT_REACTIONS:
        emoji = "🔥"

    updated_reactions = dict(DEFAULT_REACTIONS)
    found = False
    if screenings_collection is not None:
        try:
            res = screenings_collection.update_one(
                {"id": screening_id},
                {"$inc": {f"reactions.{emoji}": 1}},
            )
            if res.matched_count > 0:
                doc = screenings_collection.find_one({"id": screening_id}, {"_id": 0})
                updated_reactions = doc.get("reactions", updated_reactions)
                found = True
        except Exception:
            pass

    items = _load_local()
    for item in items:
        if item.get("id") == screening_id:
            r = item.setdefault("reactions", dict(DEFAULT_REACTIONS))
            r[emoji] = int(r.get(emoji, 0)) + 1
            if not found:
                updated_reactions = dict(r)
            found = True
    _save_local(items)

    if not found:
        raise HTTPException(status_code=404, detail="Screening not found")
    return {"success": True, "reactions": updated_reactions}


@router.delete("/admin/screenings/{screening_id}/comments/{comment_id}")
async def delete_screening_comment(
    screening_id: str,
    comment_id: str,
    _: bool = Depends(_require_admin),
):
    if screenings_collection is not None:
        try:
            screenings_collection.update_one(
                {"id": screening_id},
                {"$pull": {"comments": {"id": comment_id}}},
            )
        except Exception:
            pass

    items = _load_local()
    for item in items:
        if item.get("id") == screening_id:
            item["comments"] = [c for c in item.get("comments", []) if c.get("id") != comment_id]
    _save_local(items)
    return {"success": True}
