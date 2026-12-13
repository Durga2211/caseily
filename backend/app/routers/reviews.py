from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import uuid
import os
import shutil
import json
from datetime import datetime
from ..db import reviews_collection
from ..image_utils import process_and_upload_image
from .notifications import publish_notification

router = APIRouter(prefix="/api", tags=["reviews"])

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
REVIEWS_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "reviews_db.json")

def _backup_review_locally(review: dict):
    """Safely back up review to local reviews_db.json to prevent any data loss."""
    try:
        data = []
        if os.path.exists(REVIEWS_FILE):
            with open(REVIEWS_FILE, "r") as f:
                data = json.load(f)
        clean = {k: v for k, v in review.items() if k != "_id"}
        existing_ids = {r.get("id") for r in data}
        if clean.get("id") not in existing_ids:
            data.insert(0, clean)
            with open(REVIEWS_FILE, "w") as f:
                json.dump(data, f, indent=2)
    except Exception as e:
        print("Failed to backup review locally:", e)

def _get_local_reviews(skip: int = 0, limit: int = 500):
    """Read approved reviews from local backup file."""
    try:
        if os.path.exists(REVIEWS_FILE):
            with open(REVIEWS_FILE, "r") as f:
                data = json.load(f)
                approved = [r for r in data if r.get("status") == "approved"]
                return approved[skip:skip+limit]
    except Exception:
        pass
    return []

ADMIN_PASSWORD = "12345"
ADMIN_TOKEN = "caseily-admin-token-2024"

security = HTTPBearer(auto_error=False)

def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True

# ─── Public endpoints ────────────────────────────────────────────────────

@router.post("/reviews")
async def submit_review(
    name: str = Form(...),
    city: str = Form(""),
    stars: int = Form(5),
    quote: str = Form(...),
    photo: UploadFile = File(None),
):
    """Submit a new customer review with optional photo."""
    review_id = str(uuid.uuid4())[:8]
    photo_filename = None

    if photo and photo.filename:
        if not photo.content_type.startswith("image/"):
            raise HTTPException(400, "Only image files are allowed")
            
        file_bytes = await photo.read()
        if len(file_bytes) > 10 * 1024 * 1024:
            raise HTTPException(400, "File size exceeds 10MB limit")
            
        processed_data = process_and_upload_image(file_bytes, filename_prefix="review")
        if processed_data:
            photo_filename = processed_data
        else:
            ext = os.path.splitext(photo.filename)[1] or ".png"
            photo_filename = f"review_{review_id}{ext}"
            try:
                from ..db import fs
                if fs is not None:
                    import io
                    fs.put(io.BytesIO(file_bytes), filename=photo_filename, content_type=photo.content_type)
                else:
                    photo_filename = None
            except Exception as e:
                photo_filename = None

    review = {
        "id": review_id,
        "name": name.strip(),
        "city": city.strip(),
        "stars": max(1, min(5, stars)),
        "quote": quote.strip(),
        "photo": photo_filename,
        "status": "approved",  # Auto-approve so reviews are immediately visible & never lost
        "created_at": datetime.now().isoformat(),
    }

    if reviews_collection is not None:
        try:
            reviews_collection.insert_one(review)
        except Exception as e:
            print("MongoDB insert review error:", e)

    # Persist locally so it's doubly safe against database resets
    _backup_review_locally(review)

    thumb = None
    if photo_filename:
        thumb = photo_filename if str(photo_filename).startswith("http") else f"/uploads/{photo_filename}"
    publish_notification(
        title="New Customer Review",
        text=f"{name.strip()} rated {review['stars']}★ — {quote.strip()[:90]}",
        category="review",
        route="/reviews",
        thumbnail=thumb,
        actor=name.strip(),
        icon="⭐",
    )
    
    # ensure it's JSON serializable when returning
    review.pop("_id", None)
    return {"success": True, "message": "Review submitted successfully!", "id": review_id}


@router.get("/reviews/approved")
async def get_approved_reviews(skip: int = 0, limit: int = 500):
    """Get all approved reviews (public). Returns up to 500 reviews."""
    if reviews_collection is None:
        return {"reviews": _get_local_reviews(skip, limit)}
        
    try:
        cursor = reviews_collection.find(
            {"status": "approved"}, 
            {"_id": 0, "id": 1, "name": 1, "city": 1, "stars": 1, "quote": 1, "photo": 1, "created_at": 1}
        ).sort("created_at", -1).skip(skip).limit(limit)
        reviews = list(cursor)
        if not reviews:
            reviews = _get_local_reviews(skip, limit)
        return {"reviews": reviews}
    except Exception as e:
        print("MongoDB fetch reviews error, using local fallback:", e)
        return {"reviews": _get_local_reviews(skip, limit)}


# ─── Admin endpoints ─────────────────────────────────────────────────────

@router.post("/admin/login")
async def admin_login(password: str = Form(...)):
    """Validate admin password and return token."""
    if password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid password")
    return {"success": True, "token": ADMIN_TOKEN}


@router.get("/admin/reviews")
async def get_all_reviews(auth: bool = Depends(_require_admin)):
    """Get all reviews for admin (pending first)."""
    if reviews_collection is None:
        return {"reviews": []}
        
    # We want pending first, then sort by date
    pending = list(reviews_collection.find({"status": "pending"}, {"_id": 0}).sort("created_at", -1))
    approved = list(reviews_collection.find({"status": "approved"}, {"_id": 0}).sort("created_at", -1))
    rejected = list(reviews_collection.find({"status": "rejected"}, {"_id": 0}).sort("created_at", -1))
    
    return {"reviews": pending + approved + rejected}


@router.post("/admin/reviews/{review_id}/approve")
async def approve_review(review_id: str, auth: bool = Depends(_require_admin)):
    """Approve a pending review."""
    if reviews_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    result = reviews_collection.update_one({"id": review_id}, {"$set": {"status": "approved"}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"success": True, "message": "Review approved"}


@router.post("/admin/reviews/{review_id}/reject")
async def reject_review(review_id: str, auth: bool = Depends(_require_admin)):
    """Reject a pending review."""
    if reviews_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    result = reviews_collection.update_one({"id": review_id}, {"$set": {"status": "rejected"}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"success": True, "message": "Review rejected"}

@router.delete("/admin/reviews/{review_id}")
async def delete_review(review_id: str, auth: bool = Depends(_require_admin)):
    """Delete a review."""
    if reviews_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    result = reviews_collection.delete_one({"id": review_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"success": True, "message": "Review deleted"}

