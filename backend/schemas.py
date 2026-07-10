from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


# ---------- HCP ----------
class HCPBase(BaseModel):
    name: str
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    territory: Optional[str] = None


class HCPCreate(HCPBase):
    pass


class HCP(HCPBase):
    id: int

    class Config:
        from_attributes = True


# ---------- Interaction ----------
class InteractionBase(BaseModel):
    hcp_id: Optional[int] = None
    hcp_name_snapshot: Optional[str] = None
    interaction_type: Optional[str] = "Meeting"
    attendees: Optional[str] = None
    topic: str
    notes: str
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    sentiment: Optional[str] = "Neutral"


class InteractionCreate(InteractionBase):
    pass


class InteractionUpdate(BaseModel):
    interaction_type: Optional[str] = None
    attendees: Optional[str] = None
    topic: Optional[str] = None
    notes: Optional[str] = None
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    sentiment: Optional[str] = None


class Interaction(InteractionBase):
    id: int
    date: datetime

    class Config:
        from_attributes = True


# ---------- FollowUp ----------
class FollowUpBase(BaseModel):
    task: str
    due_date: Optional[datetime] = None
    status: str = "pending"


class FollowUpCreate(FollowUpBase):
    interaction_id: int


class FollowUp(FollowUpBase):
    id: int
    interaction_id: int

    class Config:
        from_attributes = True


# ---------- Chat ----------
class ChatRequest(BaseModel):
    message: str
    thread_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    tool_used: Optional[str] = None
    extracted_data: Optional[dict] = None
