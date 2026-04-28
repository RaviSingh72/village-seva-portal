from fastapi import APIRouter, Depends
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

from firebase_admin_config import db
from middleware.auth import get_admin_user

router = APIRouter(prefix="/schemes", tags=["schemes"])

DEFAULT_SCHEMES = [
    {
        "name": "PM Awas Yojana Gramin",
        "category": "Housing",
        "description": "Provides financial assistance to rural households for construction of pucca houses with basic amenities.",
        "eligibility": "BPL families in rural areas without a pucca house.",
        "benefits": "Up to ₹1.2 lakh in plain areas and ₹1.3 lakh in hilly/difficult areas.",
        "tags": ["housing", "rural", "BPL", "construction"],
        "isActive": True,
    },
    {
        "name": "PM-KISAN",
        "category": "Agriculture",
        "description": "Income support scheme providing ₹6000 per year to farmer families across India.",
        "eligibility": "All landholding farmer families with cultivable land.",
        "benefits": "₹6000 per year in three equal installments of ₹2000.",
        "tags": ["agriculture", "farmer", "income support"],
        "isActive": True,
    },
    {
        "name": "Ayushman Bharat PM-JAY",
        "category": "Health",
        "description": "World's largest health insurance scheme providing coverage for secondary and tertiary hospitalisation.",
        "eligibility": "Bottom 40% of India's population based on SECC database.",
        "benefits": "Health cover of ₹5 lakh per family per year.",
        "tags": ["health", "insurance", "hospital", "BPL"],
        "isActive": True,
    },
    {
        "name": "Sukanya Samriddhi Yojana",
        "category": "Women",
        "description": "Small savings scheme for the girl child to meet education and marriage expenses.",
        "eligibility": "Parents/guardians of a girl child below 10 years of age.",
        "benefits": "High interest rate (currently 8.2%), tax benefits under Section 80C.",
        "tags": ["women", "girl child", "savings", "education"],
        "isActive": True,
    },
    {
        "name": "MGNREGA",
        "category": "Employment",
        "description": "Guarantees 100 days of wage employment per year to rural households.",
        "eligibility": "Any rural household whose adult members volunteer to do unskilled manual work.",
        "benefits": "100 days of guaranteed employment at statutory minimum wages.",
        "tags": ["employment", "rural", "wages", "labour"],
        "isActive": True,
    },
    {
        "name": "PM Kaushal Vikas Yojana",
        "category": "Education",
        "description": "Skill development initiative to enable youth to take up industry-relevant skill training.",
        "eligibility": "Indian nationals who are school/college dropouts or unemployed youth.",
        "benefits": "Free skill training, certification, and placement assistance.",
        "tags": ["education", "skill", "youth", "training", "employment"],
        "isActive": True,
    },
]


class SchemeCreate(BaseModel):
    name: str
    category: str
    description: str
    eligibility: str
    benefits: str
    tags: Optional[List[str]] = []
    isActive: Optional[bool] = True


class SchemeUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    eligibility: Optional[str] = None
    benefits: Optional[str] = None
    tags: Optional[List[str]] = None
    isActive: Optional[bool] = None


@router.get("/")
async def get_schemes(category: Optional[str] = None, search: Optional[str] = None):
    docs = db.collection("schemes").where("isActive", "==", True).stream()
    schemes = []
    for doc in docs:
        data = doc.to_dict()
        data["id"] = doc.id
        schemes.append(data)

    if category:
        schemes = [s for s in schemes if s.get("category", "").lower() == category.lower()]

    if search:
        term = search.lower()
        schemes = [
            s for s in schemes
            if term in s.get("name", "").lower()
            or term in s.get("description", "").lower()
            or any(term in tag.lower() for tag in s.get("tags", []))
        ]

    return schemes


@router.post("/")
async def create_scheme(data: SchemeCreate, _: dict = Depends(get_admin_user)):
    scheme = {**data.model_dump(), "createdAt": datetime.now().isoformat()}
    doc_ref = db.collection("schemes").document()
    doc_ref.set(scheme)
    return {**scheme, "id": doc_ref.id}


@router.patch("/{scheme_id}")
async def update_scheme(scheme_id: str, data: SchemeUpdate, _: dict = Depends(get_admin_user)):
    from fastapi import HTTPException
    doc_ref = db.collection("schemes").document(scheme_id)
    if not doc_ref.get().exists:
        raise HTTPException(status_code=404, detail="Scheme not found")
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    doc_ref.update(updates)
    updated = doc_ref.get().to_dict()
    updated["id"] = scheme_id
    return updated


@router.delete("/{scheme_id}")
async def delete_scheme(scheme_id: str, _: dict = Depends(get_admin_user)):
    from fastapi import HTTPException
    doc_ref = db.collection("schemes").document(scheme_id)
    if not doc_ref.get().exists:
        raise HTTPException(status_code=404, detail="Scheme not found")
    doc_ref.delete()
    return {"message": "Scheme deleted"}


@router.post("/seed")
async def seed_schemes(_: dict = Depends(get_admin_user)):
    existing = list(db.collection("schemes").limit(1).stream())
    if existing:
        return {"message": "Schemes already seeded", "inserted": 0}

    now = datetime.now().isoformat()
    for scheme in DEFAULT_SCHEMES:
        doc_ref = db.collection("schemes").document()
        doc_ref.set({**scheme, "createdAt": now})

    return {"message": "Schemes seeded successfully", "inserted": len(DEFAULT_SCHEMES)}
