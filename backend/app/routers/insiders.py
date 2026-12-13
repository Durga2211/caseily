from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import List
import uuid
import os
from datetime import datetime
from ..db import insiders_collection, fs, vip_requests_collection
from pydantic import BaseModel
from .notifications import publish_notification

router = APIRouter(prefix="/api", tags=["insiders"])

ADMIN_TOKEN = "caseily-admin-token-2024"
security = HTTPBearer(auto_error=False)


def _require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials or credentials.credentials != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True

# ─── Public endpoints ────────────────────────────────────────────────────

@router.get("/insiders")
async def get_insider_posts():
    """Get all insider posts."""
    if insiders_collection is None:
        return {"posts": []}
    cursor = insiders_collection.find({}, {"_id": 0}).sort("created_at", -1)
    return {"posts": list(cursor)}


@router.post("/insiders/{post_id}/like")
async def like_post(post_id: str):
    """Like a post."""
    if insiders_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    result = insiders_collection.find_one_and_update(
        {"id": post_id},
        {"$inc": {"likes": 1}},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Post not found")
    return {"success": True, "likes": result["likes"]}

@router.post("/insiders/{post_id}/comment")
async def add_comment(post_id: str, request: Request):
    """Add a comment to a post."""
    data = await request.json()
    text = data.get("text")
    if not text:
        raise HTTPException(status_code=400, detail="Missing comment text")
        
    if insiders_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    author = data.get("author", "User")
    new_comment = {
        "id": str(uuid.uuid4())[:8],
        "text": str(text).strip(),
        "created_at": datetime.now().isoformat(),
        "author": author
    }
    
    result = insiders_collection.update_one(
        {"id": post_id},
        {"$push": {"comments": new_comment}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")
    publish_notification(
        title=f"{author} commented",
        text=f"\"{str(text).strip()[:100]}\"",
        category="comment",
        route="/",
        actor=str(author),
        icon="💭",
    )
    return {"success": True, "comment": new_comment}


@router.post("/insiders")
async def public_create_insider_post(
    post_type: str = Form("text"), # "text", "image"
    content: str = Form(""),
    author: str = Form("Caseily Member"),
    images: List[UploadFile] = File(None),
):
    """Create a new Community Wall / Insider post (Public)."""
    import io
    if post_type not in ["text", "image"]:
        post_type = "image" if images else "text"

    clean_content = (content or "").strip()
    clean_author = (author or "Caseily Member").strip() or "Caseily Member"

    post_id = str(uuid.uuid4())[:8]
    image_filenames = []

    if images:
        for i, img in enumerate(images):
            if img and img.filename:
                ext = os.path.splitext(img.filename)[1] or ".png"
                img_filename = f"insider_{post_id}_{i}{ext}"
                try:
                    file_bytes = await img.read()
                    if file_bytes and fs is not None:
                        fs.put(io.BytesIO(file_bytes), filename=img_filename, content_type=img.content_type or "image/jpeg")
                        image_filenames.append(img_filename)
                except Exception as e:
                    print("Insider image upload error:", e)

    if not clean_content and not image_filenames:
        raise HTTPException(status_code=400, detail="Post content or image is required")

    if image_filenames and post_type == "text":
        post_type = "image"
            
    post = {
        "id": post_id,
        "type": post_type,
        "author": clean_author,
        "content": clean_content,
        "images": image_filenames,
        "created_at": datetime.now().isoformat(),
        "likes": 0,
        "comments": []
    }

    if insiders_collection is not None:
        insiders_collection.insert_one(post)
    post.pop("_id", None)

    publish_notification(
        title=f"{clean_author} posted",
        text=clean_content[:110] or "Shared a new photo on Community Wall",
        category="post",
        route="/",
        thumbnail=f"/uploads/{image_filenames[0]}" if image_filenames else None,
        actor=clean_author,
        icon="💬",
    )

    return {"success": True, "message": "Post created successfully!", "post": post}

class VIPRequest(BaseModel):
    phone: str

@router.post("/insiders/vip-request")
async def create_vip_request(payload: VIPRequest):
    """Request access to VIP locked room."""
    if vip_requests_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    req = {
        "id": str(uuid.uuid4())[:8],
        "phone": payload.phone.strip(),
        "status": "pending",
        "created_at": datetime.now().isoformat()
    }
    
    vip_requests_collection.insert_one(req)
    req.pop("_id", None)
    return {"success": True, "message": "Request submitted"}

@router.post("/insiders/vip-check")
async def check_vip_status(payload: VIPRequest):
    """Check if a phone number has VIP access."""
    if vip_requests_collection is None:
        return {"approved": False}
    req = vip_requests_collection.find_one({"phone": payload.phone.strip()})
    if req and req.get("status") == "approved":
        return {"approved": True}
    return {"approved": False, "status": req.get("status") if req else "not_found"}

@router.get("/insiders/rooms/{room_id}/messages")
async def get_room_messages(room_id: str):
    from app.db import room_messages_collection
    if room_messages_collection is None:
        return {"messages": []}
    
    messages = list(room_messages_collection.find({"room_id": room_id}, {"_id": 0}).sort("created_at", 1).limit(100))
    return {"messages": messages}

@router.post("/insiders/rooms/{room_id}/messages")
async def create_room_message(
    room_id: str,
    text: str = Form(None),
    image: UploadFile = File(None),
    sender_name: str = Form(None),
    msg_type: str = Form("text"), # "text", "poll"
    poll_options: str = Form(None) # JSON list of strings
):
    from app.db import room_messages_collection, fs
    if room_messages_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    msg_id = str(uuid.uuid4())[:8]
    image_filename = None
    
    if image and image.filename:
        ext = os.path.splitext(image.filename)[1] or ".png"
        image_filename = f"room_{room_id}_{msg_id}{ext}"
        try:
            if fs is not None:
                fs.put(image.file, filename=image_filename, content_type=image.content_type)
        except Exception:
            image_filename = None

    options_data = []
    if msg_type == "poll" and poll_options:
        import json
        try:
            opts = json.loads(poll_options)
            options_data = [{"text": o, "votes": 0} for o in opts]
        except Exception:
            pass

    msg = {
        "id": msg_id,
        "room_id": room_id,
        "type": msg_type,
        "text": text.strip() if text else "",
        "image": image_filename,
        "sender_name": sender_name or "VIP Member",
        "poll_options": options_data,
        "created_at": datetime.now().isoformat()
    }
    
    room_messages_collection.insert_one(msg)
    msg.pop("_id", None)
    return {"success": True, "message": msg}

@router.post("/insiders/rooms/{room_id}/messages/{msg_id}/vote")
async def vote_room_poll(room_id: str, msg_id: str, request: Request):
    """Vote on a poll in a room."""
    data = await request.json()
    option_idx = data.get("option_index")
    if option_idx is None:
        raise HTTPException(status_code=400, detail="Missing option_index")
        
    from app.db import room_messages_collection
    if room_messages_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    import pymongo
    update_query = {f"poll_options.{option_idx}.votes": 1}
    result = room_messages_collection.find_one_and_update(
        {"id": msg_id, "room_id": room_id},
        {"$inc": update_query},
        return_document=pymongo.ReturnDocument.AFTER
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    result.pop("_id", None)
    return {"success": True, "message": result}


# ─── Admin endpoints ─────────────────────────────────────────────────────

@router.post("/admin/insiders")
async def create_insider_post(
    auth: bool = Depends(_require_admin),
    post_type: str = Form(...), # "text", "image", "poll"
    content: str = Form(...),
    poll_options: str = Form(None), # JSON list of strings
    images: List[UploadFile] = File(None),
):
    """Create a new Insider post (Admin only)."""
    if post_type not in ["text", "image", "poll"]:
        raise HTTPException(status_code=400, detail="Invalid post type")

    post_id = str(uuid.uuid4())[:8]
    image_filenames = []
    options_data = []

    if post_type == "poll" and poll_options:
        import json
        try:
            opts = json.loads(poll_options)
            options_data = [{"text": o, "votes": 0} for o in opts]
        except Exception:
            pass

    if images:
        for i, img in enumerate(images):
            if img and img.filename:
                ext = os.path.splitext(img.filename)[1] or ".png"
                img_filename = f"insider_{post_id}_{i}{ext}"
                try:
                    if fs is not None:
                        fs.put(img.file, filename=img_filename, content_type=img.content_type)
                        image_filenames.append(img_filename)
                except Exception:
                    pass
            
    post = {
        "id": post_id,
        "type": post_type,
        "author": "Admin",
        "content": content.strip(),
        "images": image_filenames, # array of filenames
        "poll_options": options_data,
        "created_at": datetime.now().isoformat(),
        "likes": 0,
        "comments": []
    }

    if insiders_collection is not None:
        insiders_collection.insert_one(post)
    post.pop("_id", None)

    publish_notification(
        title="CASEILYplus+ Posted",
        text=content.strip()[:110] or "New update on Community Wall",
        category="post",
        route="/",
        thumbnail=f"/uploads/{image_filenames[0]}" if image_filenames else None,
        actor="CASEILYplus+",
        icon="📢",
    )

    return {"success": True, "message": "Post created successfully!", "post": post}


@router.delete("/admin/insiders/{post_id}")
async def delete_insider_post(post_id: str, auth: bool = Depends(_require_admin)):
    """Delete a post (Admin only) and clean up associated GridFS media."""
    if insiders_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    existing = insiders_collection.find_one({"id": post_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Post not found")

    if fs is not None:
        for img_name in existing.get("images") or []:
            if isinstance(img_name, str) and not img_name.startswith("http"):
                try:
                    for gfile in fs.find({"filename": img_name}):
                        fs.delete(gfile._id)
                except Exception:
                    pass

    result = insiders_collection.delete_one({"id": post_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")

    return {"success": True, "message": "Post deleted successfully!"}


@router.delete("/admin/insiders/{post_id}/comments/{comment_id}")
async def delete_insider_comment(
    post_id: str, comment_id: str, auth: bool = Depends(_require_admin)
):
    """Delete an individual comment on a post (Admin only)."""
    if insiders_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")

    result = insiders_collection.update_one(
        {"id": post_id},
        {"$pull": {"comments": {"id": comment_id}}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")

    return {"success": True, "message": "Comment deleted successfully!"}

@router.post("/insiders/{post_id}/vote")
async def vote_poll(post_id: str, request: Request):
    """Vote on a poll."""
    data = await request.json()
    option_idx = data.get("option_index")
    if option_idx is None:
        raise HTTPException(status_code=400, detail="Missing option_index")
        
    if insiders_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    import pymongo
    update_query = {f"poll_options.{option_idx}.votes": 1}
    result = insiders_collection.find_one_and_update(
        {"id": post_id},
        {"$inc": update_query},
        return_document=pymongo.ReturnDocument.AFTER
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Post not found")
    result.pop("_id", None)
    return {"success": True, "post": result}

@router.get("/admin/vip-requests")
async def get_vip_requests(auth: bool = Depends(_require_admin)):
    """Get all VIP requests for admin."""
    if vip_requests_collection is None:
        return {"requests": []}
    
    # Sort pending first, then by date
    pending = list(vip_requests_collection.find({"status": "pending"}, {"_id": 0}).sort("created_at", -1))
    approved = list(vip_requests_collection.find({"status": "approved"}, {"_id": 0}).sort("created_at", -1))
    rejected = list(vip_requests_collection.find({"status": "rejected"}, {"_id": 0}).sort("created_at", -1))
    
    return {"requests": pending + approved + rejected}

@router.post("/admin/vip-requests/{req_id}/action")
async def action_vip_request(req_id: str, payload: dict, auth: bool = Depends(_require_admin)):
    """Approve or reject a VIP request."""
    if vip_requests_collection is None:
        raise HTTPException(status_code=500, detail="Database not configured")
        
    action = payload.get("action")
    if action not in ["approve", "reject"]:
        raise HTTPException(status_code=400, detail="Invalid action")
        
    status = "approved" if action == "approve" else "rejected"
    result = vip_requests_collection.update_one({"id": req_id}, {"$set": {"status": status}})
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
        
    return {"success": True, "status": status}
