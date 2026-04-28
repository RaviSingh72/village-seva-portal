from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from firebase_admin_config import db
from middleware.auth import get_admin_user

router = APIRouter(prefix="/admin", tags=["admin"])


class UserUpdate(BaseModel):
    isActive: Optional[bool] = None
    name: Optional[str] = None
    role: Optional[str] = None


@router.get("/dashboard")
async def get_dashboard(_: dict = Depends(get_admin_user)):
    users = list(db.collection("users").stream())
    complaints = list(db.collection("complaints").stream())
    appointments = list(db.collection("appointments").stream())

    complaint_dicts = [d.to_dict() for d in complaints]
    appointment_dicts = [d.to_dict() for d in appointments]

    # Aggregate complaint types
    type_counts: dict = {}
    for c in complaint_dicts:
        t = c.get("type", "Other")
        type_counts[t] = type_counts.get(t, 0) + 1
    complaints_by_type = [{"type": k, "count": v} for k, v in type_counts.items()]

    # Recent complaints (last 5 by createdAt)
    sorted_complaints = sorted(complaint_dicts, key=lambda x: x.get("createdAt", ""), reverse=True)
    recent_complaints = [
        {
            "complaintId": c.get("complaintId"),
            "type": c.get("type"),
            "status": c.get("status"),
            "userName": c.get("userName"),
            "createdAt": c.get("createdAt"),
        }
        for c in sorted_complaints[:5]
    ]

    # Recent appointments (last 5 by createdAt)
    sorted_appointments = sorted(appointment_dicts, key=lambda x: x.get("createdAt", ""), reverse=True)
    recent_appointments = [
        {
            "appointmentId": a.get("appointmentId"),
            "centre": a.get("centre"),
            "date": a.get("date"),
            "timeSlot": a.get("timeSlot"),
            "status": a.get("status"),
            "userName": a.get("userName"),
        }
        for a in sorted_appointments[:5]
    ]

    return {
        "stats": {
            "totalUsers": len(users),
            "totalComplaints": len(complaints),
            "openComplaints": sum(1 for c in complaint_dicts if c.get("status") == "Open"),
            "inProgressComplaints": sum(1 for c in complaint_dicts if c.get("status") == "In Progress"),
            "resolvedComplaints": sum(1 for c in complaint_dicts if c.get("status") == "Resolved"),
            "totalAppointments": len(appointments),
        },
        "complaintsByType": complaints_by_type,
        "recentComplaints": recent_complaints,
        "recentAppointments": recent_appointments,
    }


@router.get("/users")
async def get_users(_: dict = Depends(get_admin_user)):
    docs = (
        db.collection("users")
        .where("role", "==", "citizen")
        .order_by("createdAt", direction="DESCENDING")
        .stream()
    )
    users = []
    for doc in docs:
        data = doc.to_dict()
        data["id"] = doc.id
        users.append(data)
    return users


@router.patch("/users/{user_id}")
async def update_user(user_id: str, data: UserUpdate, _: dict = Depends(get_admin_user)):
    doc_ref = db.collection("users").document(user_id)
    if not doc_ref.get().exists:
        raise HTTPException(status_code=404, detail="User not found")
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    doc_ref.update(updates)
    updated = doc_ref.get().to_dict()
    updated["id"] = user_id
    return updated
