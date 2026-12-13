import json
import os
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from ..db import suggestions_collection
from .notifications import publish_notification

router = APIRouter(prefix="/api", tags=["suggestions"])

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "caseily-admin-token-2024")
security = HTTPBearer(auto_error=False)
SUGGESTIONS_FILE = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "suggestions_db.json",
)


def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid admin token")
    return True


def _load_local_suggestions() -> list[dict]:
    if os.path.exists(SUGGESTIONS_FILE):
        try:
            with open(SUGGESTIONS_FILE, "r") as f:
                data = json.load(f)
                if isinstance(data, list):
                    return data
        except Exception:
            pass
    return []


def _save_local_suggestions(items: list[dict]):
    try:
        with open(SUGGESTIONS_FILE, "w") as f:
            json.dump(items, f, indent=2)
    except Exception as exc:
        print(f"Local suggestions save warning: {exc}")


class SuggestionCreate(BaseModel):
    name: Optional[str] = "Anonymous Member"
    contact: Optional[str] = ""
    message: str


@router.post("/suggestions")
async def create_suggestion(payload: SuggestionCreate):
    clean_message = (payload.message or "").strip()
    if not clean_message:
        raise HTTPException(status_code=400, detail="Please enter your suggestion")

    clean_name = (payload.name or "Anonymous Member").strip() or "Anonymous Member"
    clean_contact = (payload.contact or "").strip()

    doc = {
        "id": uuid.uuid4().hex[:10],
        "name": clean_name[:80],
        "contact": clean_contact[:80],
        "message": clean_message[:1200],
        "created_at": datetime.utcnow().isoformat() + "Z",
    }

    if suggestions_collection is not None:
        try:
            suggestions_collection.insert_one(dict(doc))
        except Exception as exc:
            print(f"MongoDB insert suggestion error: {exc}")

    local_items = _load_local_suggestions()
    local_items.insert(0, dict(doc))
    _save_local_suggestions(local_items)

    publish_notification(
        title="New Suggestion Box Entry",
        text=f"{clean_name}: {clean_message[:100]}",
        category="suggestion",
        route="/admin",
        actor=clean_name,
        icon="💡",
    )

    return {"success": True, "suggestion": doc}


@router.get("/admin/suggestions")
async def get_admin_suggestions(_: bool = Depends(_require_admin)):
    if suggestions_collection is not None:
        try:
            docs = list(suggestions_collection.find({}, {"_id": 0}).sort("created_at", -1))
            if docs:
                return {"suggestions": docs}
        except Exception as exc:
            print(f"MongoDB read suggestions error: {exc}")

    return {"suggestions": _load_local_suggestions()}


@router.delete("/admin/suggestions/{suggestion_id}")
async def delete_suggestion(suggestion_id: str, _: bool = Depends(_require_admin)):
    deleted = False
    if suggestions_collection is not None:
        try:
            res = suggestions_collection.delete_one({"id": suggestion_id})
            if res.deleted_count > 0:
                deleted = True
        except Exception as exc:
            print(f"MongoDB delete suggestion error: {exc}")

    local_items = _load_local_suggestions()
    filtered = [s for s in local_items if s.get("id") != suggestion_id]
    if len(filtered) != len(local_items):
        _save_local_suggestions(filtered)
        deleted = True

    if not deleted:
        raise HTTPException(status_code=404, detail="Suggestion not found")

    return {"success": True}
