from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db, HCP
from app.models.schemas import HCPCreate, HCPResponse

router = APIRouter()


@router.get("/", response_model=List[HCPResponse])
def list_hcps(db: Session = Depends(get_db)):
    hcps = db.query(HCP).all()
    if not hcps:
        # Seed some sample HCPs
        seed_hcps = [
            HCP(name="Dr. Sarah Chen", specialty="Oncology", institution="St. Mary's Medical Center", email="s.chen@stmarys.com", territory="North", tier="A"),
            HCP(name="Dr. James Patel", specialty="Cardiology", institution="Heart & Vascular Institute", email="j.patel@hvi.org", territory="South", tier="A"),
            HCP(name="Dr. Emily Rodriguez", specialty="Neurology", institution="NeuroHealth Clinic", email="e.rodriguez@neurohc.com", territory="East", tier="B"),
            HCP(name="Dr. Michael Thompson", specialty="Internal Medicine", institution="City General Hospital", email="m.thompson@cgh.net", territory="West", tier="B"),
            HCP(name="Dr. Aisha Okafor", specialty="Rheumatology", institution="Joint Care Center", email="a.okafor@jcc.org", territory="North", tier="C"),
        ]
        for h in seed_hcps:
            db.add(h)
        db.commit()
        hcps = db.query(HCP).all()
    return hcps


@router.get("/{hcp_id}", response_model=HCPResponse)
def get_hcp(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp


@router.post("/", response_model=HCPResponse)
def create_hcp(hcp: HCPCreate, db: Session = Depends(get_db)):
    db_hcp = HCP(**hcp.dict())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp
