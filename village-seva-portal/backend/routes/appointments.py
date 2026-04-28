from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

from firebase_admin_config import db
from middleware.auth import get_current_user, get_admin_user

router = APIRouter(prefix="/appointments", tags=["appointments"])


class AppointmentCreate(BaseModel):
    centre: str
    date: str
    timeSlot: str
    purpose: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: str


@router.post("/")
async def create_appointment(data: AppointmentCreate, user: dict = Depends(get_current_user)):
    existing = list(
        db.collection("appointments")
        .where("centre", "==", data.centre)
        .where("date", "==", data.date)
        .where("timeSlot", "==", data.timeSlot)
        .where("status", "==", "Booked")
        .stream()
    )
    if existing:
        raise HTTPException(status_code=400, detail="This time slot is already booked")

    year = datetime.now().year
    count = len(list(db.collection("appointments").where("appointmentId", ">=", f"APT-{year}-").stream())) + 1
    appointment_id = f"APT-{year}-{count:04d}"

    appointment = {
        "appointmentId": appointment_id,
        "userId": user["uid"],
        "userName": user["name"],
        "centre": data.centre,
        "date": data.date,
        "timeSlot": data.timeSlot,
        "purpose": data.purpose,
        "status": "Booked",
        "createdAt": datetime.now().isoformat(),
    }

    doc_ref = db.collection("appointments").document()
    doc_ref.set(appointment)
    return {**appointment, "id": doc_ref.id}


@router.get("/")
async def get_appointments(user: dict = Depends(get_current_user)):
    ref = db.collection("appointments")

    if user["role"] == "admin":
        docs = ref.order_by("date").stream()
    else:
        docs = ref.where("userId", "==", user["uid"]).order_by("date").stream()

    result = []
    for doc in docs:
        data = doc.to_dict()
        data["id"] = doc.id
        result.append(data)

    return result


@router.get("/stats/summary")
async def appointment_stats(_: dict = Depends(get_admin_user)):
    docs = list(db.collection("appointments").stream())
    total = len(docs)
    booked = sum(1 for d in docs if d.to_dict().get("status") == "Booked")
    completed = sum(1 for d in docs if d.to_dict().get("status") == "Completed")
    cancelled = sum(1 for d in docs if d.to_dict().get("status") == "Cancelled")
    return {"total": total, "booked": booked, "completed": completed, "cancelled": cancelled}


@router.patch("/{appointment_id}")
async def update_appointment(appointment_id: str, data: AppointmentUpdate, user: dict = Depends(get_current_user)):
    doc_ref = db.collection("appointments").document(appointment_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Appointment not found")

    existing = doc.to_dict()

    if user["role"] != "admin":
        if existing.get("userId") != user["uid"]:
            raise HTTPException(status_code=403, detail="Access denied")
        if data.status != "Cancelled":
            raise HTTPException(status_code=403, detail="Citizens can only cancel appointments")

    doc_ref.update({"status": data.status})
    updated = doc_ref.get().to_dict()
    updated["id"] = appointment_id
    return updated
