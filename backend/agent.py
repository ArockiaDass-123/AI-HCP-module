import os
import operator
from dotenv import load_dotenv

load_dotenv()

from typing import TypedDict, Annotated, List
from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import ToolNode, tools_condition
from langchain_groq import ChatGroq
from langchain_core.messages import (
    BaseMessage, HumanMessage, SystemMessage, AIMessage, ToolMessage
)
from langchain_core.tools import tool
from pydantic import Field
from datetime import datetime

from database import SessionLocal
import models

# ---------------------------------------------------------------------------
# gemma2-9b-it was decommissioned by Groq on 2026-07-10.
# The task allows llama-3.3-70b-versatile as an explicit alternative.
# ---------------------------------------------------------------------------
GROQ_MODEL = "llama-3.3-70b-versatile"


# ---------------------------------------------------------------------------
# Tool 1: Log Interaction
# ---------------------------------------------------------------------------

@tool
def log_interaction(
    hcp_name: str = Field(description="Full name of the Healthcare Professional"),
    topic: str = Field(description="Main topic or product discussed"),
    notes: str = Field(description="Detailed narrative notes of the interaction"),
    sentiment: str = Field(description="HCP sentiment: Positive, Neutral, or Negative", default="Neutral"),
    interaction_type: str = Field(description="Type: Meeting, Call, Conference, or Email", default="Meeting"),
    attendees: str = Field(description="Comma-separated list of other attendees", default=""),
    outcomes: str = Field(description="Key outcomes or agreements reached", default=""),
    follow_up_actions: str = Field(description="Specific follow-up tasks agreed upon", default=""),
) -> str:
    """
    Logs a new interaction with a Healthcare Professional (HCP) into the CRM database.
    Use whenever the user describes a meeting, call, or visit with an HCP.
    """
    db = SessionLocal()
    try:
        new_interaction = models.Interaction(
            hcp_name_snapshot=hcp_name,
            topic=topic,
            notes=notes,
            sentiment=sentiment,
            interaction_type=interaction_type,
            attendees=attendees,
            outcomes=outcomes,
            follow_up_actions=follow_up_actions,
            date=datetime.now(),
        )
        db.add(new_interaction)
        db.commit()
        db.refresh(new_interaction)
        return (
            f"Successfully logged interaction ID {new_interaction.id} for {hcp_name}. "
            f"Topic: {topic}. Sentiment: {sentiment}."
        )
    except Exception as e:
        db.rollback()
        return f"Error logging interaction: {str(e)}"
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Tool 2: Edit Interaction
# ---------------------------------------------------------------------------

@tool
def edit_interaction(
    interaction_id: str = Field(description="Numeric ID of the interaction to edit (pass as string)"),
    notes: str = Field(description="Updated detailed notes", default=None),
    topic: str = Field(description="Updated topic", default=None),
    sentiment: str = Field(description="Updated sentiment (Positive, Neutral, Negative)", default=None),
    outcomes: str = Field(description="Updated outcomes or agreements", default=None),
    follow_up_actions: str = Field(description="Updated follow-up actions", default=None),
) -> str:
    """
    Edits an existing interaction record in the CRM database.
    Only fields explicitly provided are updated.
    """
    db = SessionLocal()
    try:
        interaction_id = int(interaction_id)
        interaction = (
            db.query(models.Interaction)
            .filter(models.Interaction.id == interaction_id)
            .first()
        )
        if not interaction:
            return f"Interaction with ID {interaction_id} not found."

        if notes is not None:
            interaction.notes = notes
        if topic is not None:
            interaction.topic = topic
        if sentiment is not None:
            interaction.sentiment = sentiment
        if outcomes is not None:
            interaction.outcomes = outcomes
        if follow_up_actions is not None:
            interaction.follow_up_actions = follow_up_actions

        db.commit()
        return f"Successfully updated interaction ID {interaction_id}."
    except Exception as e:
        db.rollback()
        return f"Error updating interaction: {str(e)}"
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Tool 3: Get HCP History
# ---------------------------------------------------------------------------

@tool
def get_hcp_history(
    hcp_name: str = Field(description="Full or partial name of the HCP")
) -> str:
    """
    Retrieves the most recent interaction history for a specific Healthcare Professional.
    """
    db = SessionLocal()
    try:
        interactions = (
            db.query(models.Interaction)
            .filter(models.Interaction.hcp_name_snapshot.ilike(f"%{hcp_name}%"))
            .order_by(models.Interaction.date.desc())
            .limit(5)
            .all()
        )

        if not interactions:
            return f"No interaction history found for '{hcp_name}'."

        lines = []
        for i in interactions:
            date_str = i.date.strftime("%Y-%m-%d") if i.date else "Unknown"
            lines.append(
                f"ID {i.id} | {date_str} | {i.interaction_type} | {i.topic} | Sentiment: {i.sentiment}\n"
                f"  Notes: {(i.notes or '')[:120]}{'...' if len(i.notes or '') > 120 else ''}"
            )
        return f"Last {len(lines)} interactions with {hcp_name}:\n\n" + "\n\n".join(lines)
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Tool 4: Schedule Follow-Up
# ---------------------------------------------------------------------------

@tool
def schedule_follow_up(
    interaction_id: str = Field(description="ID of the related interaction (pass as string)"),
    task: str = Field(description="Description of the follow-up task"),
) -> str:
    """
    Schedules a follow-up task linked to a specific interaction.
    """
    db = SessionLocal()
    try:
        interaction_id = int(interaction_id)
        interaction = (
            db.query(models.Interaction)
            .filter(models.Interaction.id == interaction_id)
            .first()
        )
        if not interaction:
            return f"Cannot schedule follow-up. Interaction ID {interaction_id} not found."

        new_fu = models.FollowUp(
            interaction_id=interaction_id,
            task=task,
            status="pending",
        )
        db.add(new_fu)
        db.commit()
        db.refresh(new_fu)
        return (
            f"Follow-up task scheduled (ID: {new_fu.id}). "
            f"Task: '{task}' linked to interaction {interaction_id}."
        )
    except Exception as e:
        db.rollback()
        return f"Error scheduling follow-up: {str(e)}"
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Tool 5: Search Product Info
# ---------------------------------------------------------------------------

@tool
def search_product_info(
    query: str = Field(description="Product name, drug name, or keyword to search")
) -> str:
    """
    Searches the internal pharmaceutical product knowledge base for drug information,
    clinical trial results, side effects, dosing, and usage guidelines.
    """
    knowledge_base = {
        "oncoboost": (
            "OncoBoost (pembrolizumab analog) — Oncology PD-1 inhibitor. "
            "Indicated for advanced NSCLC and melanoma. Key efficacy: 45% ORR in Phase III KEYNOTE-X trial. "
            "Common AEs: fatigue (25%), immune-related pneumonitis (8%). "
            "Dosing: 200mg IV every 3 weeks."
        ),
        "cardiomax": (
            "CardioMax (sacubitril/valsartan generic) — Heart failure ARNI therapy. "
            "Indicated for HFrEF (EF < 40%). Phase III showed 20% reduction in CV death vs enalapril. "
            "Contraindicated in patients with prior ACE inhibitor angioedema. "
            "Dosing: Start 24/26mg BID, titrate to 97/103mg BID."
        ),
        "neuracalm": (
            "NeuraCalm (pregabalin extended-release) — CNS agent for neuropathic pain. "
            "Indicated for diabetic peripheral neuropathy and fibromyalgia. "
            "Phase III: 58% pain reduction at Week 12. AEs: dizziness (28%), somnolence (22%). "
            "Schedule V controlled substance."
        ),
        "drug x": "Drug X — Cardiology investigational compound. Common side effects include mild headache and fatigue.",
        "drug y": "Drug Y — Antihypertensive agent. Do not use in patients with severe asthma or COPD.",
        "cardiology": "Cardiology portfolio: CardioMax (HFrEF), Drug X (investigational), Drug Y (hypertension).",
        "oncology": "Oncology portfolio: OncoBoost (NSCLC, melanoma). Key KOLs: Dr. Patel, Dr. Chen.",
    }

    query_lower = query.lower()
    results = [info for key, info in knowledge_base.items()
               if key in query_lower or any(w in key for w in query_lower.split())]

    return "\n\n".join(results) if results else (
        f"No product information found for '{query}'. "
        "Available: OncoBoost, CardioMax, NeuraCalm, Drug X, Drug Y."
    )


# ---------------------------------------------------------------------------
# LangGraph Setup
# ---------------------------------------------------------------------------

agent_tools = [
    log_interaction,
    edit_interaction,
    get_hcp_history,
    schedule_follow_up,
    search_product_info,
]


class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], operator.add]


SYSTEM_PROMPT = """You are PharmAI, an intelligent CRM assistant for pharmaceutical field representatives in the life sciences industry.

Your primary role is to help field reps efficiently log, manage, and analyse their interactions with Healthcare Professionals (HCPs).

## Your Tools:
1. log_interaction — Save an HCP interaction to the CRM. Extract structured data from natural language.
2. edit_interaction — Update an existing interaction record.
3. get_hcp_history — Retrieve past interactions for an HCP.
4. schedule_follow_up — Create a follow-up task linked to an interaction.
5. search_product_info — Look up drug/product information from the knowledge base.

## Guidelines:
- Always confirm what action you took after using a tool.
- Extract ALL structured data from the user's message before calling log_interaction.
- Infer sentiment: "excited/enthusiastic/positive" → Positive; "hesitant/concerned/busy" → Neutral; "dismissed/rejected/skeptical" → Negative.
- After logging, always suggest relevant follow-up actions.
- Be concise, professional, and life-science-focused.
"""


def _build_graph(api_key: str):
    """Build and compile a fresh LangGraph state machine with the given API key."""
    llm = ChatGroq(model=GROQ_MODEL, temperature=0, api_key=api_key)
    llm_with_tools = llm.bind_tools(agent_tools)

    def chatbot_node(state: AgentState) -> dict:
        messages = state["messages"]
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=SYSTEM_PROMPT)] + messages
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    gb = StateGraph(AgentState)
    gb.add_node("chatbot", chatbot_node)
    gb.add_node("tools", ToolNode(tools=agent_tools))
    gb.add_conditional_edges("chatbot", tools_condition)
    gb.add_edge("tools", "chatbot")
    gb.add_edge(START, "chatbot")
    return gb.compile()


# ---------------------------------------------------------------------------
# Public API used by FastAPI
# ---------------------------------------------------------------------------

def process_chat_message(message: str) -> dict:
    """
    Entry point called by the FastAPI /api/chat endpoint.
    Lazily initialises the LLM on each call so GROQ_API_KEY is always current.
    Returns a dict with 'response', 'tool_used', and 'extracted_data'.
    """
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key:
        return {
            "response": "GROQ_API_KEY is not set. Add it to backend/.env and restart the server.",
            "tool_used": None,
            "extracted_data": None,
        }

    try:
        langgraph_app = _build_graph(api_key)
        initial_state: AgentState = {"messages": [HumanMessage(content=message)]}

        final_response = ""
        tool_used = None
        extracted_data = None

        for event in langgraph_app.stream(initial_state):
            for _node, value in event.items():
                if "messages" not in value:
                    continue
                for msg in value["messages"]:
                    if hasattr(msg, "tool_calls") and msg.tool_calls:
                        tool_used = msg.tool_calls[0]["name"]
                        extracted_data = msg.tool_calls[0].get("args", {})
                    if (hasattr(msg, "content") and msg.content
                            and isinstance(msg, AIMessage)):
                        final_response = msg.content

        return {
            "response": final_response or "Request processed.",
            "tool_used": tool_used,
            "extracted_data": extracted_data,
        }

    except Exception as e:
        err = str(e)
        if "401" in err or "invalid_api_key" in err or "AuthenticationError" in err:
            return {
                "response": "Groq API key is invalid or expired. Please update GROQ_API_KEY in backend/.env.",
                "tool_used": None,
                "extracted_data": None,
            }
        if "429" in err or "rate_limit" in err:
            return {
                "response": "Groq rate limit reached. Please wait a moment and try again.",
                "tool_used": None,
                "extracted_data": None,
            }
        if "decommissioned" in err or "model_decommissioned" in err:
            return {
                "response": f"The model '{GROQ_MODEL}' is no longer available on Groq. Please update GROQ_MODEL in agent.py.",
                "tool_used": None,
                "extracted_data": None,
            }
        return {
            "response": f"Agent error: {err[:400]}",
            "tool_used": None,
            "extracted_data": None,
        }
