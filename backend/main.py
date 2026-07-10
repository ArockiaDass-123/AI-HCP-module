from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from dotenv import load_dotenv

import models
import schemas
from database import engine, get_db
import agent

load_dotenv()

# Create tables on startup
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI-First CRM HCP Module",
    description="FastAPI backend for an AI-first CRM system focused on Healthcare Professional interactions.",
    version="1.0.0",
)

# CORS — allow all origins for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Chat (LangGraph Agent)
# ---------------------------------------------------------------------------

@app.post("/api/chat", response_model=schemas.ChatResponse)
def chat_with_agent(chat_request: schemas.ChatRequest):
    """Conversational interaction logging via the LangGraph PharmAI agent."""
    try:
        result = agent.process_chat_message(chat_request.message)
        return schemas.ChatResponse(**result)
    except Exception as e:
        import traceback
        traceback.print_exc()
        # Return a friendly 200 JSON so the frontend always gets a valid response
        return schemas.ChatResponse(
            response=f"❌ Backend error: {str(e)[:300]}. Check the server logs.",
            tool_used=None,
            extracted_data=None,
        )



# ---------------------------------------------------------------------------
# HCPs
# ---------------------------------------------------------------------------

@app.get("/api/hcps", response_model=List[schemas.HCP])
def list_hcps(db: Session = Depends(get_db)):
    """Return all HCPs in the database."""
    return db.query(models.HCP).all()


@app.post("/api/hcps", response_model=schemas.HCP)
def create_hcp(hcp: schemas.HCPCreate, db: Session = Depends(get_db)):
    """Create a new HCP record."""
    db_hcp = models.HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp


# ---------------------------------------------------------------------------
# Interactions
# ---------------------------------------------------------------------------

@app.post("/api/interactions", response_model=schemas.Interaction)
def create_interaction(interaction: schemas.InteractionCreate, db: Session = Depends(get_db)):
    """Manual form submission of an interaction."""
    db_interaction = models.Interaction(**interaction.model_dump())
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction


@app.get("/api/interactions", response_model=List[schemas.Interaction])
def read_interactions(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Retrieve all interactions, newest first."""
    return (
        db.query(models.Interaction)
        .order_by(models.Interaction.date.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@app.get("/api/interactions/{interaction_id}", response_model=schemas.Interaction)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    """Retrieve a single interaction by ID."""
    interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction


@app.put("/api/interactions/{interaction_id}", response_model=schemas.Interaction)
def update_interaction(
    interaction_id: int,
    interaction: schemas.InteractionUpdate,
    db: Session = Depends(get_db),
):
    """Edit an existing interaction (manual form)."""
    db_interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    update_data = interaction.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_interaction, key, value)

    db.commit()
    db.refresh(db_interaction)
    return db_interaction


@app.delete("/api/interactions/{interaction_id}")
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    """Delete an interaction record."""
    db_interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    # Delete associated follow-ups first
    db.query(models.FollowUp).filter(models.FollowUp.interaction_id == interaction_id).delete()
    db.delete(db_interaction)
    db.commit()
    return {"message": f"Interaction {interaction_id} deleted successfully"}


# ---------------------------------------------------------------------------
# Follow-Ups
# ---------------------------------------------------------------------------

@app.post("/api/follow-ups", response_model=schemas.FollowUp)
def create_follow_up(follow_up: schemas.FollowUpCreate, db: Session = Depends(get_db)):
    """Create a follow-up task."""
    db_follow_up = models.FollowUp(**follow_up.model_dump())
    db.add(db_follow_up)
    db.commit()
    db.refresh(db_follow_up)
    return db_follow_up


@app.get("/api/follow-ups", response_model=List[schemas.FollowUp])
def list_follow_ups(db: Session = Depends(get_db)):
    """List all follow-up tasks."""
    return db.query(models.FollowUp).all()


@app.put("/api/follow-ups/{follow_up_id}", response_model=schemas.FollowUp)
def update_follow_up_status(follow_up_id: int, status: str, db: Session = Depends(get_db)):
    """Update follow-up status (pending / done)."""
    db_fu = db.query(models.FollowUp).filter(models.FollowUp.id == follow_up_id).first()
    if not db_fu:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    db_fu.status = status
    db.commit()
    db.refresh(db_fu)
    return db_fu


# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {"status": "ok", "message": "AI-First CRM HCP Module API is running."}
