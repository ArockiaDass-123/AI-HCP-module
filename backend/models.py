from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base


class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    specialty = Column(String)
    hospital = Column(String)
    territory = Column(String, nullable=True)

    interactions = relationship("Interaction", back_populates="hcp")


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=True)
    hcp_name_snapshot = Column(String, nullable=True)
    interaction_type = Column(String, default="Meeting")  # Meeting, Call, Conference, Email
    date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    attendees = Column(String, nullable=True)
    topic = Column(String)
    notes = Column(Text)
    outcomes = Column(Text, nullable=True)
    follow_up_actions = Column(Text, nullable=True)
    sentiment = Column(String, nullable=True, default="Neutral")

    hcp = relationship("HCP", back_populates="interactions")
    follow_ups = relationship("FollowUp", back_populates="interaction")


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    interaction_id = Column(Integer, ForeignKey("interactions.id"))
    task = Column(String)
    due_date = Column(DateTime, nullable=True)
    status = Column(String, default="pending")

    interaction = relationship("Interaction", back_populates="follow_ups")
