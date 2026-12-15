from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import os
import re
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
    emoji: Optional[str] = "😎"
    username: Optional[str] = ""
    email: Optional[str] = ""
    phone_brand: Optional[str] = ""
    phone_model: Optional[str] = ""
    location: Optional[str] = ""
    instagram_id: Optional[str] = ""


class UserLogin(BaseModel):
    phone: str  # Accepts either phone number or User ID (@username)
    password: str


class ProfileUpdate(BaseModel):
    id: Optional[str] = None
    phone: Optional[str] = None
    name: Optional[str] = None
    emoji: Optional[str] = None
    username: Optional[str] = None
    email: Optional[str] = None
    phone_brand: Optional[str] = None
    phone_model: Optional[str] = None
    location: Optional[str] = None
    instagram_id: Optional[str] = None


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
    emoji: Optional[str] = "😎"
    username: Optional[str] = ""
    email: Optional[str] = ""
    phone_brand: Optional[str] = ""
    phone_model: Optional[str] = ""
    location: Optional[str] = ""
    instagram_id: Optional[str] = ""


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


@router.get("/check-username")
async def check_username_availability(username: str = Query(...), exclude_id: Optional[str] = Query(None)):
    """Check whether a @username is valid and unused across all users."""
    clean_handle = (username or "").strip().lstrip("@").lower()
    if not clean_handle:
        return {"available": False, "valid": False, "username": "", "reason": "Username is required"}
    if not re.fullmatch(r"[a-z0-9_.]{3,24}", clean_handle):
        return {
            "available": False,
            "valid": False,
            "username": clean_handle,
            "reason": "Use 3–24 chars: lowercase letters, numbers, _ or ."
        }
    if users_collection is None:
        return {"available": True, "valid": True, "username": clean_handle, "reason": ""}

    q = {"username": clean_handle}
    if exclude_id:
        q["id"] = {"$ne": exclude_id}
    exists = users_collection.find_one(q) is not None
    return {
        "available": not exists,
        "valid": True,
        "username": clean_handle,
        "reason": "" if not exists else f"@{clean_handle} is already taken"
    }


@router.post("/signup", response_model=UserResponse)
async def signup(user: UserCreate):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    clean_phone = (user.phone or "").strip()
    clean_name = (user.name or "").strip()
    clean_username = (user.username or "").strip().lstrip("@").lower()
    clean_email = (user.email or "").strip()
    clean_brand = (user.phone_brand or "").strip()
    clean_model = (user.phone_model or "").strip()
    clean_location = (user.location or "").strip()
    clean_insta = (user.instagram_id or "").strip().lstrip("@")
    clean_emoji = (user.emoji or "😎").strip()[:8] or "😎"

    if not clean_name or not clean_phone or not user.password or not clean_username:
        raise HTTPException(status_code=400, detail="Username, name, phone, and password are required")

    if not re.fullmatch(r"[a-z0-9_.]{3,24}", clean_username):
        raise HTTPException(
            status_code=400,
            detail="Username must be 3–24 characters using letters, numbers, underscore (_), or dot (.)"
        )

    if users_collection.find_one({"phone": clean_phone}):
        raise HTTPException(status_code=400, detail="Phone number already registered")

    if users_collection.find_one({"username": clean_username}):
        raise HTTPException(status_code=400, detail=f"Username @{clean_username} is already taken. Please choose a unique username.")

    user_id = str(uuid.uuid4())
    new_user = {
        "id": user_id,
        "name": clean_name,
        "phone": clean_phone,
        "password": user.password,
        "emoji": clean_emoji,
        "username": clean_username,
        "username_locked": True,
        "email": clean_email,
        "phone_brand": clean_brand,
        "phone_model": clean_model,
        "location": clean_location,
        "instagram_id": clean_insta,
        "status": "pending",  # Admin must approve before user can log in
        "created_at": datetime.now().isoformat(),
    }

    users_collection.insert_one(new_user)

    return UserResponse(
        id=user_id,
        name=clean_name,
        phone=clean_phone,
        created_at=new_user["created_at"],
        status="pending",
        posts_count=0,
        emoji=clean_emoji,
        username=clean_username,
        email=clean_email,
        phone_brand=clean_brand,
        phone_model=clean_model,
        location=clean_location,
        instagram_id=clean_insta,
    )


@router.post("/login", response_model=UserResponse)
async def login(user: UserLogin):
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    clean_identifier = (user.phone or "").strip()
    clean_handle = clean_identifier.lstrip("@").lower()
    db_user = users_collection.find_one(
        {"$or": [{"phone": clean_identifier}, {"username": clean_handle}]}
    )

    if not db_user or db_user.get("password") != user.password:
        raise HTTPException(status_code=401, detail="Invalid phone / User ID or password")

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
    member_emoji = db_user.get("emoji") or "😎"

    return UserResponse(
        id=str(db_user.get("id", db_user.get("_id", ""))),
        name=member_name,
        phone=db_user.get("phone", clean_identifier),
        created_at=db_user.get("created_at", ""),
        status="approved",
        emoji=member_emoji,
        username=db_user.get("username", ""),
        email=db_user.get("email", ""),
        phone_brand=db_user.get("phone_brand", ""),
        phone_model=db_user.get("phone_model", ""),
        location=db_user.get("location", ""),
        instagram_id=db_user.get("instagram_id", ""),
    )


@router.put("/profile", response_model=UserResponse)
async def update_own_profile(payload: ProfileUpdate):
    """Allow existing signed-in users to update their emoji, User ID, and profile fields."""
    if users_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    query = None
    if payload.id:
        query = {"id": payload.id}
    elif payload.phone:
        query = {"phone": payload.phone}
    if not query:
        raise HTTPException(status_code=400, detail="User identifier required")

    db_user = users_collection.find_one(query)
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    updates = {"updated_at": datetime.now().isoformat()}
    if payload.name is not None and payload.name.strip():
        updates["name"] = payload.name.strip()[:80]
    if payload.emoji is not None and payload.emoji.strip():
        updates["emoji"] = payload.emoji.strip()[:8]
    if payload.username is not None:
        existing_handle = (db_user.get("username") or "").strip().lstrip("@").lower()
        next_handle = payload.username.strip().lstrip("@").lower()
        if existing_handle:
            # Username is permanently locked once claimed
            if next_handle and next_handle != existing_handle:
                raise HTTPException(
                    status_code=400,
                    detail=f"Username @{existing_handle} is permanently locked to your account and cannot be changed."
                )
        elif next_handle:
            if not re.fullmatch(r"[a-z0-9_.]{3,24}", next_handle):
                raise HTTPException(
                    status_code=400,
                    detail="Username must be 3–24 characters using letters, numbers, underscore (_), or dot (.)"
                )
            existing_other = users_collection.find_one({"username": next_handle, "id": {"$ne": db_user.get("id")}})
            if existing_other:
                raise HTTPException(status_code=400, detail=f"Username @{next_handle} is already taken.")
            updates["username"] = next_handle
            updates["username_locked"] = True
    if payload.email is not None:
        updates["email"] = payload.email.strip()[:120]
    if payload.phone_brand is not None:
        updates["phone_brand"] = payload.phone_brand.strip()[:60]
    if payload.phone_model is not None:
        updates["phone_model"] = payload.phone_model.strip()[:80]
    if payload.location is not None:
        updates["location"] = payload.location.strip()[:100]
    if payload.instagram_id is not None:
        updates["instagram_id"] = payload.instagram_id.strip().lstrip("@")[:80]

    users_collection.update_one(query, {"$set": updates})
    fresh = users_collection.find_one(query)
    return UserResponse(
        id=str(fresh.get("id", fresh.get("_id", ""))),
        name=fresh.get("name", "Member"),
        phone=fresh.get("phone", ""),
        created_at=fresh.get("created_at", ""),
        status=fresh.get("status", "approved"),
        emoji=fresh.get("emoji") or "😎",
        username=fresh.get("username", ""),
        email=fresh.get("email", ""),
        phone_brand=fresh.get("phone_brand", ""),
        phone_model=fresh.get("phone_model", ""),
        location=fresh.get("location", ""),
        instagram_id=fresh.get("instagram_id", ""),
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
                    emoji=doc.get("emoji") or "😎",
                    username=doc.get("username", ""),
                    email=doc.get("email", ""),
                    phone_brand=doc.get("phone_brand", ""),
                    phone_model=doc.get("phone_model", ""),
                    location=doc.get("location", ""),
                    instagram_id=doc.get("instagram_id", ""),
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
