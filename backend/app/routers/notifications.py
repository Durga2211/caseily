import os
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from ..db import notifications_collection

router = APIRouter(prefix="/api", tags=["notifications"])

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "caseily-admin-token-2024")
security = HTTPBearer(auto_error=False)

# In-memory fallback so notifications still work if MongoDB is unreachable in local dev
_FALLBACK_NOTIFICATIONS: list[dict] = []


def publish_notification(
    text: str,
    title: str = "Caseily Insider",
    category: str = "broadcast",
    route: str = "/",
    thumbnail: Optional[str] = None,
    actor: Optional[str] = None,
    icon: str = "🔔",
) -> Optional[dict]:
    """Create and persist a mobile-style activity notification without blocking callers."""
    clean_text = (text or "").strip()
    if not clean_text:
        return None

    new_notif = {
        "id": uuid.uuid4().hex[:10],
        "app": "CASEILY insider",
        "title": (title or "Caseily Insider").strip()[:80],
        "text": clean_text[:220],
        "category": category or "broadcast",
        "route": route or "/",
        "thumbnail": thumbnail,
        "actor": actor,
        "icon": icon or "🔔",
        "created_at": datetime.utcnow().isoformat() + "Z",
    }

    try:
        if notifications_collection is not None:
            notifications_collection.insert_one(dict(new_notif))
            # Keep only the latest 30 notifications
            cursor = (
                notifications_collection.find({}, {"id": 1})
                .sort("created_at", -1)
                .skip(30)
            )
            docs_to_delete = [doc["id"] for doc in cursor if "id" in doc]
            if docs_to_delete:
                notifications_collection.delete_many({"id": {"$in": docs_to_delete}})
        else:
            _FALLBACK_NOTIFICATIONS.insert(0, dict(new_notif))
            del _FALLBACK_NOTIFICATIONS[30:]
    except Exception as exc:
        print(f"Notification publish warning: {exc}")

    return new_notif


@router.get("/notifications")
async def get_notifications():
    """Public endpoint to get latest notifications (for iOS-style live alerts and tray)."""
    if notifications_collection is None:
        return {"notifications": list(_FALLBACK_NOTIFICATIONS)}

    cursor = notifications_collection.find({}, {"_id": 0}).sort("created_at", -1).limit(30)
    return {"notifications": list(cursor)}


@router.post("/admin/notifications")
async def create_notification(
    payload: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid admin token")

    text = (payload.get("text") or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Notification text is required")

    new_notif = publish_notification(
        text=text,
        title=payload.get("title") or "Caseily Broadcast",
        category="broadcast",
        route=payload.get("route") or "/",
        thumbnail=payload.get("thumbnail"),
        actor="CASEILYplus+",
        icon=payload.get("icon") or "📢",
    )
    return {"status": "success", "notification": new_notif}


@router.delete("/admin/notifications/{notif_id}")
async def delete_notification(
    notif_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid admin token")

    if notifications_collection is None:
        before = len(_FALLBACK_NOTIFICATIONS)
        _FALLBACK_NOTIFICATIONS[:] = [n for n in _FALLBACK_NOTIFICATIONS if n.get("id") != notif_id]
        if len(_FALLBACK_NOTIFICATIONS) == before:
            raise HTTPException(status_code=404, detail="Notification not found")
        return {"status": "success"}

    result = notifications_collection.delete_one({"id": notif_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")

    return {"status": "success"}
