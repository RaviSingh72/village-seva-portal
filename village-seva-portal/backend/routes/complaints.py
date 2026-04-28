from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

from firebase_admin_config import db
from middleware.auth import get_current_user, get_admin_user

router = APIRouter(prefix="/complaints", tags=["complaints"])


class ComplaintCreate(BaseModel):
    type: str
    description: str
    location: Optional[str] = None


class ComplaintUpdate(BaseModel):
    status: Optional[str] = None
    adminNote: Optional[str] = None


@router.post("/")
async def create_complaint(data: ComplaintCreate, user: dict = Depends(get_current_user)):
    complaints_ref = db.collection("complaints")
    year = datetime.now().year
    count = len(list(complaints_ref.where("complaintId", ">=", f"CMP-{year}-").stream())) + 1
    complaint_id = f"CMP-{year}-{count:04d}"

    complaint = {
        "complaintId": complaint_id,
        "userId": user["uid"],
        "userName": user["name"],
        "type": data.type,
        "description": data.description,
        "location": data.location,
        "status": "Open",
        "createdAt": datetime.now().isoformat(),
        "adminNote": None,
        "resolvedAt": None,
    }

    doc_ref = complaints_ref.document()
    doc_ref.set(complaint)

    return {**complaint, "id": doc_ref.id}


@router.get("/")
async def get_complaints(user: dict = Depends(get_current_user)):
    complaints_ref = db.collection("complaints")

    if user["role"] == "admin":
        docs = complaints_ref.order_by("createdAt", direction="DESCENDING").stream()
    else:
        docs = complaints_ref.where("userId", "==", user["uid"]).order_by("createdAt", direction="DESCENDING").stream()

    complaints = []
    for doc in docs:
        data = doc.to_dict()
        data["id"] = doc.id
        complaints.append(data)

    return complaints


@router.get("/stats/summary")
async def complaint_stats(_: dict = Depends(get_admin_user)):
    docs = list(db.collection("complaints").stream())
    total = len(docs)
    open_count = sum(1 for d in docs if d.to_dict().get("status") == "Open")
    in_progress = sum(1 for d in docs if d.to_dict().get("status") == "In Progress")
    resolved = sum(1 for d in docs if d.to_dict().get("status") == "Resolved")
    return {"total": total, "open": open_count, "in_progress": in_progress, "resolved": resolved}


@router.get("/{complaint_id}")
async def get_complaint(complaint_id: str, user: dict = Depends(get_current_user)):
    doc = db.collection("complaints").document(complaint_id).get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Complaint not found")
    data = doc.to_dict()
    data["id"] = doc.id
    if user["role"] != "admin" and data.get("userId") != user["uid"]:
        raise HTTPException(status_code=403, detail="Access denied")
    return data


@router.patch("/{complaint_id}")
async def update_complaint(complaint_id: str, data: ComplaintUpdate, _: dict = Depends(get_admin_user)):
    doc_ref = db.collection("complaints").document(complaint_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Complaint not found")

    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    if updates.get("status") == "Resolved":
        updates["resolvedAt"] = datetime.now().isoformat()

    doc_ref.update(updates)
    updated = doc_ref.get().to_dict()
    updated["id"] = complaint_id
    return updated
