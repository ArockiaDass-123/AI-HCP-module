"""
seed_data.py -- Run this ONCE to populate the database with demo HCPs and interactions.
Usage: python seed_data.py
"""
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from database import SessionLocal, engine
import models
from datetime import datetime, timedelta

models.Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    # ---- Seed HCPs ----
    if db.query(models.HCP).count() == 0:
        hcps = [
            models.HCP(name="Dr. Aisha Patel", specialty="Oncology", hospital="City Cancer Center", territory="North"),
            models.HCP(name="Dr. James Chen", specialty="Cardiology", hospital="University Hospital", territory="East"),
            models.HCP(name="Dr. Sara Mitchell", specialty="Neurology", hospital="Metro Medical Center", territory="West"),
            models.HCP(name="Dr. Robert Kumar", specialty="Internal Medicine", hospital="General Hospital", territory="South"),
            models.HCP(name="Dr. Emily Torres", specialty="Hematology", hospital="Blood & Cancer Institute", territory="North"),
        ]
        db.add_all(hcps)
        db.commit()
        print(f"✅ Seeded {len(hcps)} HCPs")
    else:
        print("ℹ️ HCPs already exist, skipping.")

    # ---- Seed Interactions ----
    if db.query(models.Interaction).count() == 0:
        interactions = [
            models.Interaction(
                hcp_name_snapshot="Dr. Aisha Patel",
                interaction_type="Meeting",
                topic="OncoBoost Phase III Results",
                notes="Dr. Patel reviewed the KEYNOTE-X Phase III data. She was very impressed with the 45% ORR and asked for the full publication. She wants to include OncoBoost in her next NSCLC patient cohort.",
                sentiment="Positive",
                outcomes="Dr. Patel agreed to prescribe OncoBoost for 3 eligible patients in Q3.",
                follow_up_actions="Send the full KEYNOTE-X PDF and schedule a follow-up in 2 weeks.",
                date=datetime.now() - timedelta(days=3),
            ),
            models.Interaction(
                hcp_name_snapshot="Dr. James Chen",
                interaction_type="Call",
                topic="CardioMax HFrEF Efficacy",
                notes="Brief phone call. Dr. Chen is cautious about switching current stable patients. Mentioned concerns about titration complexity.",
                sentiment="Neutral",
                outcomes="Agreed to review the titration guide we will send.",
                follow_up_actions="Email the CardioMax titration protocol and patient case studies.",
                date=datetime.now() - timedelta(days=7),
            ),
            models.Interaction(
                hcp_name_snapshot="Dr. Sara Mitchell",
                interaction_type="Conference",
                topic="NeuraCalm Neuropathic Pain — AAN Annual Meeting",
                notes="Met Dr. Mitchell at the AAN booth. She is very interested in NeuraCalm for fibromyalgia patients. Asked about the Schedule V classification and its impact on prescribing.",
                sentiment="Positive",
                outcomes="Exchanged contact info. She will review the full prescribing information.",
                follow_up_actions="Add Dr. Mitchell to advisory board invite list and send PI document.",
                date=datetime.now() - timedelta(days=14),
            ),
        ]
        db.add_all(interactions)
        db.commit()

        # ---- Seed Follow-Ups ----
        all_interactions = db.query(models.Interaction).all()
        follow_ups = [
            models.FollowUp(interaction_id=all_interactions[0].id, task="Send KEYNOTE-X Phase III PDF to Dr. Patel", status="pending"),
            models.FollowUp(interaction_id=all_interactions[0].id, task="Schedule follow-up meeting in 2 weeks", status="pending"),
            models.FollowUp(interaction_id=all_interactions[1].id, task="Email CardioMax titration protocol", status="done"),
        ]
        db.add_all(follow_ups)
        db.commit()
        print(f"✅ Seeded {len(interactions)} interactions and {len(follow_ups)} follow-ups")
    else:
        print("ℹ️ Interactions already exist, skipping.")

    print("\n🎉 Database seeding complete!")
finally:
    db.close()
