from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import List
import uuid
import os
import io
from datetime import datetime
from ..db import stories_collection, settings_collection, fs
from ..image_utils import upload_to_s3
from .notifications import publish_notification

router = APIRouter(prefix="/api", tags=["stories"])

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "caseily-admin-token-2024")
security = HTTPBearer(auto_error=False)
MAX_STORY_FILE_BYTES = 20 * 1024 * 1024  # 20 MB per file

DEFAULT_STORIES = [
    {
        "id": "reviews",
        "label": "Reviews",
        "cover": "/highlights/cover_reviews.jpg",
        "emoji": "",
        "stories": [
            "/highlights/review1.png",
            "/highlights/review2.png",
            "/highlights/review3.png",
            "/highlights/review4.png",
            "/highlights/review5.png",
        ],
        "sort_order": 1,
        "is_default": True,
    },
    {
        "id": "happy_customers",
        "label": "Caseily Insider",
        "cover": "/happy_customers/img1.png",
        "emoji": "",
        "stories": [
            "/happy_customers/img1.png",
            "/happy_customers/img2.jpg",
            "/happy_customers/img3.jpg",
            "/happy_customers/img4.jpg",
        ],
        "sort_order": 2,
        "is_default": True,
    },
    {
        "id": "our_products",
        "label": "Our Products",
        "cover": "/our_products/img1.png",
        "emoji": "",
        "stories": [
            "/our_products/img1.png",
            "/our_products/img2.png",
            "/our_products/img3.png",
            "/our_products/img4.png",
        ],
        "sort_order": 3,
        "is_default": True,
    },
    {
        "id": "about_us",
        "label": "About Us",
        "cover": "",
        "emoji": "🤝",
        "stories": ["/og-image.png"],
        "sort_order": 4,
        "is_default": True,
    },
    {
        "id": "our_vision",
        "label": "Our Vision",
        "cover": "",
        "emoji": "👁️",
        "stories": ["/og-image.png"],
        "sort_order": 5,
        "is_default": True,
    },
    {
        "id": "brands_we_deal",
        "label": "Brands We Deal",
        "cover": "",
        "emoji": "📱",
        "stories": ["/og-image.png"],
        "sort_order": 6,
        "is_default": True,
    },
    {
        "id": "knowledge",
        "label": "Knowledge",
        "cover": "",
        "emoji": "🧠",
        "stories": ["/og-image.png"],
        "sort_order": 7,
        "is_default": True,
    },
]


def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True


def seed_default_stories():
    """Seed the initial Spotlight stories into MongoDB once so admins can edit or delete any of them."""
    if stories_collection is None or settings_collection is None:
        return
    try:
        marker = settings_collection.find_one({"_id": "stories_seeded"})
        if marker and marker.get("done"):
            return
        if stories_collection.count_documents({}) == 0:
            now_iso = datetime.utcnow().isoformat()
            docs = [{**s, "created_at": now_iso, "gridfs_files": []} for s in DEFAULT_STORIES]
            stories_collection.insert_many(docs)
        settings_collection.update_one(
            {"_id": "stories_seeded"},
            {"$set": {"done": True, "seeded_at": datetime.utcnow().isoformat()}},
            upsert=True,
        )
    except Exception as e:
        print("Story seeding error:", e)


async def _store_media_file(upload: UploadFile, prefix: str):
    """Validate and persist a story cover/slide to S3 or MongoDB GridFS."""
    if not upload or not upload.filename:
        return None, None

    content_type = upload.content_type or "application/octet-stream"
    if not (content_type.startswith("image/") or content_type.startswith("video/")):
        raise HTTPException(status_code=400, detail="Only image or video files are allowed for stories")

    file_bytes = await upload.read()
    if not file_bytes:
        return None, None
    if len(file_bytes) > MAX_STORY_FILE_BYTES:
        raise HTTPException(status_code=400, detail="Each story file must be under 20MB")

    ext = os.path.splitext(upload.filename)[1].lower() or (".mp4" if content_type.startswith("video/") else ".jpg")
    filename = f"{prefix}_{uuid.uuid4().hex[:10]}{ext}"

    s3_url = upload_to_s3(file_bytes, f"stories/{filename}", content_type)
    if s3_url:
        return s3_url, None

    if fs is None:
        raise HTTPException(status_code=500, detail="Persistent media storage is not configured")

    fs.put(io.BytesIO(file_bytes), filename=filename, content_type=content_type)
    return filename, filename


# ─── Public endpoints ────────────────────────────────────────────────────

@router.get("/stories")
async def get_public_stories():
    """Return all active Spotlight stories ordered for the homepage header."""
    if stories_collection is None:
        return {"stories": DEFAULT_STORIES, "seeded": False}

    seed_default_stories()
    docs = list(stories_collection.find({}, {"_id": 0, "gridfs_files": 0}).sort([("sort_order", 1), ("created_at", -1)]))
    return {"stories": docs, "seeded": True}


# ─── Admin endpoints (Bearer token protected) ───────────────────────────

@router.get("/admin/stories")
async def get_admin_stories(_: bool = Depends(_require_admin)):
    if stories_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
    seed_default_stories()
    docs = list(stories_collection.find({}, {"_id": 0}).sort([("sort_order", 1), ("created_at", -1)]))
    return {"stories": docs}


@router.post("/admin/stories")
async def create_story(
    label: str = Form(...),
    emoji: str = Form(""),
    cover: UploadFile = File(None),
    slides: List[UploadFile] = File(None),
    _: bool = Depends(_require_admin),
):
    if stories_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    clean_label = (label or "").strip()[:60]
    if not clean_label:
        raise HTTPException(status_code=400, detail="Story title/label is required")

    clean_emoji = (emoji or "").strip()[:8]
    story_id = f"story_{uuid.uuid4().hex[:8]}"
    gridfs_files = []

    cover_ref = ""
    if cover and cover.filename:
        if not (cover.content_type or "").startswith("image/"):
            raise HTTPException(status_code=400, detail="Cover file must be an image")
        stored_ref, gfs_name = await _store_media_file(cover, f"{story_id}_cover")
        if stored_ref:
            cover_ref = stored_ref
        if gfs_name:
            gridfs_files.append(gfs_name)

    slide_refs = []
    if slides:
        for idx, slide in enumerate(slides):
            if slide and slide.filename:
                stored_ref, gfs_name = await _store_media_file(slide, f"{story_id}_s{idx}")
                if stored_ref:
                    slide_refs.append(stored_ref)
                if gfs_name:
                    gridfs_files.append(gfs_name)

    if not slide_refs:
        if cover_ref:
            slide_refs = [cover_ref]
        elif clean_emoji:
            slide_refs = ["/og-image.png"]
        else:
            raise HTTPException(status_code=400, detail="Please upload at least one story photo/video or enter an emoji")

    if not cover_ref and not clean_emoji:
        first_slide = slide_refs[0]
        if isinstance(first_slide, str) and not first_slide.lower().endswith((".mp4", ".webm", ".mov")):
            cover_ref = first_slide
        else:
            clean_emoji = "🎬"

    story_doc = {
        "id": story_id,
        "label": clean_label,
        "cover": cover_ref,
        "emoji": clean_emoji,
        "stories": slide_refs,
        "sort_order": 0,
        "is_default": False,
        "gridfs_files": gridfs_files,
        "created_at": datetime.utcnow().isoformat(),
    }

    stories_collection.insert_one(story_doc)
    story_doc.pop("_id", None)
    thumb = cover_ref if (isinstance(cover_ref, str) and cover_ref) else (slide_refs[0] if slide_refs else None)
    publish_notification(
        title="New Spotlight Story",
        text=f"{clean_label} — tap to view full-screen story",
        category="story",
        route="/",
        thumbnail=thumb if (thumb and not str(thumb).lower().endswith((".mp4", ".webm", ".mov"))) else None,
        actor="CASEILYplus+",
        icon=clean_emoji or "📸",
    )
    return {"success": True, "story": story_doc}


@router.post("/admin/stories/{story_id}/slides")
async def append_story_slides(
    story_id: str,
    slides: List[UploadFile] = File(...),
    _: bool = Depends(_require_admin),
):
    if stories_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    existing = stories_collection.find_one({"id": story_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Story not found")

    new_refs = []
    new_gfs = []
    for idx, slide in enumerate(slides):
        if slide and slide.filename:
            stored_ref, gfs_name = await _store_media_file(slide, f"{story_id}_add_{idx}")
            if stored_ref:
                new_refs.append(stored_ref)
            if gfs_name:
                new_gfs.append(gfs_name)

    if not new_refs:
        raise HTTPException(status_code=400, detail="No valid slide media provided")

    stories_collection.update_one(
        {"id": story_id},
        {
            "$push": {
                "stories": {"$each": new_refs},
                "gridfs_files": {"$each": new_gfs},
            }
        },
    )
    updated = stories_collection.find_one({"id": story_id}, {"_id": 0})
    thumb = new_refs[0] if new_refs else None
    publish_notification(
        title="Story Updated",
        text=f"New slide added to {existing.get('label', 'Spotlight Story')}",
        category="story",
        route="/",
        thumbnail=thumb if (thumb and not str(thumb).lower().endswith((".mp4", ".webm", ".mov"))) else None,
        actor="CASEILYplus+",
        icon=existing.get("emoji") or "📸",
    )
    return {"success": True, "story": updated}


@router.delete("/admin/stories/{story_id}")
async def delete_story(story_id: str, _: bool = Depends(_require_admin)):
    if stories_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    existing = stories_collection.find_one({"id": story_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Story not found")

    # Clean up stored GridFS media owned by this story
    if fs is not None:
        for fname in existing.get("gridfs_files", []):
            try:
                for grid_file in fs.find({"filename": fname}):
                    fs.delete(grid_file._id)
            except Exception as e:
                print("GridFS cleanup warning:", e)

    result = stories_collection.delete_one({"id": story_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Story not found")

    return {"success": True, "deleted_id": story_id}


@router.delete("/admin/stories/{story_id}/slides")
async def delete_story_slide(
    story_id: str,
    slide_index: int = Query(..., ge=0),
    _: bool = Depends(_require_admin),
):
    """Remove a single slide image/video from a Spotlight story highlight by index."""
    if stories_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    existing = stories_collection.find_one({"id": story_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Story not found")

    slides = list(existing.get("stories") or [])
    if slide_index >= len(slides):
        raise HTTPException(status_code=404, detail="Slide index out of range")

    removed_ref = slides.pop(slide_index)
    gridfs_files = list(existing.get("gridfs_files") or [])

    if isinstance(removed_ref, str) and removed_ref.startswith("/api/stories/media/"):
        fname = removed_ref.rsplit("/", 1)[-1]
        if fname in gridfs_files:
            gridfs_files.remove(fname)
        if fs is not None:
            try:
                for grid_file in fs.find({"filename": fname}):
                    fs.delete(grid_file._id)
            except Exception as exc:
                print("GridFS slide cleanup warning:", exc)

    stories_collection.update_one(
        {"id": story_id},
        {"$set": {"stories": slides, "gridfs_files": gridfs_files}},
    )
    updated = stories_collection.find_one({"id": story_id}, {"_id": 0})
    return {"success": True, "story": updated}


@router.put("/admin/stories/{story_id}/cover")
async def update_story_cover(
    story_id: str,
    cover: UploadFile = File(...),
    _: bool = Depends(_require_admin),
):
    """Update a Spotlight story highlight's cover image (Instagram Highlights style)."""
    if stories_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    existing = stories_collection.find_one({"id": story_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Story not found")

    if not cover or not cover.filename or not (cover.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Cover file must be an image")

    stored_ref, gfs_name = await _store_media_file(cover, f"{story_id}_cover_{uuid.uuid4().hex[:6]}")
    if not stored_ref:
        raise HTTPException(status_code=500, detail="Failed to store cover image")

    gridfs_files = list(existing.get("gridfs_files") or [])
    old_cover = existing.get("cover") or ""
    if isinstance(old_cover, str) and old_cover.startswith("/api/stories/media/"):
        old_fname = old_cover.rsplit("/", 1)[-1]
        if old_fname in gridfs_files:
            gridfs_files.remove(old_fname)
        if fs is not None:
            try:
                for grid_file in fs.find({"filename": old_fname}):
                    fs.delete(grid_file._id)
            except Exception as exc:
                print("GridFS old cover cleanup warning:", exc)

    if gfs_name:
        gridfs_files.append(gfs_name)

    stories_collection.update_one(
        {"id": story_id},
        {"$set": {"cover": stored_ref, "gridfs_files": gridfs_files}},
    )
    updated = stories_collection.find_one({"id": story_id}, {"_id": 0})
    return {"success": True, "story": updated}
