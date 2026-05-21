from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.db.database import get_db, Interaction, HCP
from app.models.schemas import InteractionCreate, InteractionUpdate, InteractionResponse
from datetime import datetime

router = APIRouter()


@router.get("/", response_model=List[dict])
def list_interactions(
    hcp_id: Optional[int] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(Interaction)
    if hcp_id:
        query = query.filter(Interaction.hcp_id == hcp_id)
    interactions = query.order_by(Interaction.date.desc()).limit(limit).all()
    return [
        {
            "id": i.id,
            "hcp_id": i.hcp_id,
            "hcp_name": i.hcp_name,
            "interaction_type": i.interaction_type,
            "date": i.date.isoformat() if i.date else None,
            "duration_minutes": i.duration_minutes,
            "location": i.location,
            "products_discussed": i.products_discussed,
            "objectives": i.objectives,
            "notes": i.notes,
            "summary": i.summary,
            "sentiment_score": i.sentiment_score,
            "outcome": i.outcome,
            "follow_up_date": i.follow_up_date.isoformat() if i.follow_up_date else None,
            "follow_up_notes": i.follow_up_notes,
            "samples_provided": i.samples_provided,
            "materials_shared": i.materials_shared,
            "ai_insights": i.ai_insights,
            "created_at": i.created_at.isoformat() if i.created_at else None,
            "updated_at": i.updated_at.isoformat() if i.updated_at else None,
        }
        for i in interactions
    ]


@router.get("/{interaction_id}", response_model=dict)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return {
        "id": interaction.id,
        "hcp_id": interaction.hcp_id,
        "hcp_name": interaction.hcp_name,
        "interaction_type": interaction.interaction_type,
        "date": interaction.date.isoformat() if interaction.date else None,
        "duration_minutes": interaction.duration_minutes,
        "location": interaction.location,
        "products_discussed": interaction.products_discussed,
        "objectives": interaction.objectives,
        "notes": interaction.notes,
        "summary": interaction.summary,
        "sentiment_score": interaction.sentiment_score,
        "outcome": interaction.outcome,
        "follow_up_date": interaction.follow_up_date.isoformat() if interaction.follow_up_date else None,
        "follow_up_notes": interaction.follow_up_notes,
        "samples_provided": interaction.samples_provided,
        "materials_shared": interaction.materials_shared,
        "ai_insights": interaction.ai_insights,
        "created_at": interaction.created_at.isoformat() if interaction.created_at else None,
    }


@router.post("/", response_model=dict)
def create_interaction(interaction: InteractionCreate, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == interaction.hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")

    db_interaction = Interaction(
        hcp_id=interaction.hcp_id,
        hcp_name=hcp.name,
        interaction_type=interaction.interaction_type,
        date=datetime.utcnow(),
        duration_minutes=interaction.duration_minutes,
        location=interaction.location,
        products_discussed=interaction.products_discussed,
        objectives=interaction.objectives,
        notes=interaction.notes,
        outcome=interaction.outcome,
        follow_up_notes=interaction.follow_up_notes,
        samples_provided=interaction.samples_provided,
        materials_shared=interaction.materials_shared,
    )
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return {"id": db_interaction.id, "message": "Interaction created", "hcp_name": hcp.name}


@router.put("/{interaction_id}", response_model=dict)
def update_interaction(interaction_id: int, update: InteractionUpdate, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(interaction, key, value)
    interaction.updated_at = datetime.utcnow()

    db.commit()
    return {"id": interaction_id, "message": "Interaction updated"}


@router.delete("/{interaction_id}")
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    db.delete(interaction)
    db.commit()
    return {"message": "Interaction deleted"}
