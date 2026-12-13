from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import os
import uuid
from app.db import (
    users_collection,
    insiders_collection,
    room_messages_collection,
    stage_messages_collection,
    fs,
)
from .notifications import publish_notification

router = APIRouter()

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "caseily-admin-token-2024")
security = HTTPBearer(auto_error=False)


def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True


class UserCreate(BaseModel):
    name: str
    phone: str
    password: str


class UserLogin(BaseModel):
    phone: str
    password: str


class UserStatusUpdate(BaseModel):
    status: str  # "approved" | "rejected" | "pending"


class SessionCheckRequest(BaseModel):
    id: Optional[str] = None
    phone: Optional[str] = None


class UserResponse(BaseModel):
    id: str
    name: str
    phone: str
    created_at: str
    status: str = "pending"
    posts_count: Optional[int] = 0


def _cleanup_post_media(post_doc: dict):
    if fs is None or not post_doc:
        return
    for img_name in post_doc.get("images") or []:
        if isinstance(img_name, str) and not img_name.startswith("http"):
            try:
                for gfile in fs.find({"filename": img_name}):
                    fs.delete(gfile._id)
            except Exception:
                pass


@router.post("/signup", response_model=UserResponse)
async def signup(user: UserCreate):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    clean_phone = (user.phone or "").strip()
    clean_name = (user.name or "").strip()
    if not clean_name or not clean_phone or not user.password:
        raise HTTPException(status_code=400, detail="Name, phone, and password are required")

    existing_user = users_collection.find_one({"phone": clean_phone})
    if existing_user:
        raise HTTPException(status_code=400, detail="Phone number already registered")

    user_id = str(uuid.uuid4())
    new_user = {
        "id": user_id,
        "name": clean_name,
        "phone": clean_phone,
        "password": user.password,
        "status": "pending",  # Admin must approve before user can log in
        "created_at": datetime.now().isoformat(),
    }

    users_collection.insert_one(new_user)

    publish_notification(
        title="New Sign-Up Request",
        text=f"{clean_name} requested access to Caseily Insider",
        category="auth",
        route="/admin",
        actor=clean_name,
        icon="✨",
    )

    return UserResponse(
        id=user_id,
        name=clean_name,
        phone=clean_phone,
        created_at=new_user["created_at"],
        status="pending",
        posts_count=0,
    )


@router.post("/login", response_model=UserResponse)
async def login(user: UserLogin):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    clean_phone = (user.phone or "").strip()
    db_user = users_collection.find_one({"phone": clean_phone})

    if not db_user or db_user.get("password") != user.password:
        raise HTTPException(status_code=401, detail="Invalid phone number or password")

    user_status = db_user.get("status", "pending")
    if user_status == "rejected":
        raise HTTPException(
            status_code=403,
            detail="Your account access has been rejected or suspended by admin.",
        )
    if user_status != "approved":
        raise HTTPException(
            status_code=403,
            detail="Your account is pending admin approval. Please wait for admin approval before logging in.",
        )

    member_name = db_user.get("name", "Member")
    publish_notification(
        title="Member Signed In",
        text=f"{member_name} logged into Caseily Insider",
        category="auth",
        route="/",
        actor=member_name,
        icon="👋",
    )

    return UserResponse(
        id=str(db_user.get("id", db_user.get("_id", ""))),
        name=db_user.get("name", "Member"),
        phone=db_user.get("phone", clean_phone),
        created_at=db_user.get("created_at", ""),
        status="approved",
    )


@router.post("/status-check")
async def check_session_status(payload: SessionCheckRequest):
    """Verify a stored client session is still approved and active."""
    if users_collection is None:
        return {"allowed": True, "status": "approved"}

    query = None
    if payload.id:
        query = {"id": payload.id}
    elif payload.phone:
        query = {"phone": payload.phone.strip()}
    if not query:
        return {"allowed": False, "status": "missing"}

    db_user = users_collection.find_one(query)
    if not db_user and payload.phone:
        db_user = users_collection.find_one({"phone": payload.phone.strip()})
    if not db_user:
        return {"allowed": False, "status": "deleted"}

    status = db_user.get("status", "pending")
    return {"allowed": status == "approved", "status": status}


# ─── Admin User & Activity Management (Bearer Token Protected) ────────────

@router.get("/users", response_model=List[UserResponse])
async def get_users(_: bool = Depends(_require_admin)):
    if users_collection is None:
        return []

    users = []
    try:
        cursor = list(users_collection.find().sort("created_at", -1))
        # Sort pending first, then approved, then rejected
        order = {"pending": 0, "approved": 1, "rejected": 2}
        cursor.sort(key=lambda d: order.get(d.get("status", "pending"), 0))

        for doc in cursor:
            name = doc.get("name", "Unknown")
            p_count = 0
            if insiders_collection is not None and name:
                p_count = insiders_collection.count_documents({"author": name})
            users.append(
                UserResponse(
                    id=str(doc.get("id", doc.get("_id", ""))),
                    name=name,
                    phone=doc.get("phone", "Unknown"),
                    created_at=doc.get("created_at", ""),
                    status=doc.get("status", "pending"),
                    posts_count=p_count,
                )
            )
    except Exception as e:
        print(f"Error fetching users: {e}")
    return users


@router.post("/admin/users/{user_id}/status")
async def update_user_status(
    user_id: str,
    payload: UserStatusUpdate,
    _: bool = Depends(_require_admin),
):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    if payload.status not in ("approved", "rejected", "pending"):
        raise HTTPException(status_code=400, detail="Invalid status value")

    result = users_collection.update_one(
        {"id": user_id},
        {"$set": {"status": payload.status, "updated_at": datetime.now().isoformat()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")

    return {"success": True, "id": user_id, "status": payload.status}


@router.get("/admin/users/{user_id}/activity")
async def get_user_activity(user_id: str, _: bool = Depends(_require_admin)):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    user_doc = users_collection.find_one({"id": user_id})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")

    user_name = user_doc.get("name", "")
    posts = []
    if insiders_collection is not None and user_name:
        posts = list(
            insiders_collection.find({"author": user_name}, {"_id": 0}).sort("created_at", -1)
        )

    return {"user_id": user_id, "name": user_name, "posts": posts}


@router.delete("/admin/users/{user_id}/content")
async def delete_user_content(user_id: str, _: bool = Depends(_require_admin)):
    """Delete all posts, comments, and room/stage messages authored by this user."""
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    user_doc = users_collection.find_one({"id": user_id})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")

    user_name = user_doc.get("name", "")
    deleted_posts = 0

    if insiders_collection is not None and user_name:
        user_posts = list(insiders_collection.find({"author": user_name}))
        for p in user_posts:
            _cleanup_post_media(p)
        res = insiders_collection.delete_many({"author": user_name})
        deleted_posts = res.deleted_count
        # Also remove any comments made by this user on any post
        insiders_collection.update_many(
            {},
            {"$pull": {"comments": {"author": user_name}}},
        )

    if room_messages_collection is not None and user_name:
        room_messages_collection.delete_many({"sender_name": user_name})
    if stage_messages_collection is not None and user_name:
        stage_messages_collection.delete_many({"author": user_name})

    return {"success": True, "deleted_posts": deleted_posts}


@router.delete("/admin/users/{user_id}")
async def delete_user(
    user_id: str,
    wipe_content: bool = Query(True),
    _: bool = Depends(_require_admin),
):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    user_doc = users_collection.find_one({"id": user_id})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")

    if wipe_content:
        await delete_user_content(user_id, True)

    users_collection.delete_one({"id": user_id})
    return {"success": True, "deleted_id": user_id}
