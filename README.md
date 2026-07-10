# AI-First CRM HCP Module 🩺

An **AI-first Customer Relationship Management (CRM)** system for pharmaceutical field representatives, focused on the Healthcare Professional (HCP) module. The system allows reps to log interactions via a structured form **or** via a natural-language conversational interface powered by LangGraph + Groq's `gemma2-9b-it`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 (Vite), Redux Toolkit, Tailwind CSS v4, Google Inter Font |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy (SQLite for local dev) |
| **AI Framework** | LangGraph 0.5, LangChain 0.3 |
| **LLM** | Groq API — `gemma2-9b-it` (primary), `llama-3.3-70b-versatile` (context) |
| **Database** | SQLite (default) — swap to PostgreSQL/MySQL by changing `DATABASE_URL` |

---

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│                      React Frontend                       │
│  ┌─────────────────┐        ┌──────────────────────────┐ │
│  │  InteractionForm│        │  ChatInterface (PharmAI) │ │
│  │  - Structured   │        │  - Conversational UI     │ │
│  │    form entry   │        │  - Tool-use indicators   │ │
│  │  - Edit mode    │        │  - Extracted data cards  │ │
│  └────────┬────────┘        └────────────┬─────────────┘ │
│           │                              │                │
│           │      Redux State (Toolkit)   │                │
│           └──────────────┬──────────────┘                │
└──────────────────────────┼──────────────────────────────┘
                           │ HTTP/REST
┌──────────────────────────▼──────────────────────────────┐
│                   FastAPI Backend                         │
│  /api/chat  →  LangGraph Agent (PharmAI)                 │
│  /api/interactions  (CRUD)                               │
│  /api/follow-ups  (CRUD)                                 │
│  /api/hcps  (list/create)                                │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│   LangGraph Agent State Machine                           │
│                                                          │
│   START → [chatbot_node] ←→ [tool_node] → END           │
│                                                          │
│   Tools:                                                 │
│   1. log_interaction       4. schedule_follow_up         │
│   2. edit_interaction      5. search_product_info        │
│   3. get_hcp_history                                     │
└──────────────────────────┬──────────────────────────────┘
                           │ SQLAlchemy ORM
┌──────────────────────────▼──────────────────────────────┐
│         SQLite / PostgreSQL / MySQL Database              │
│   Tables: hcps, interactions, follow_ups                 │
└─────────────────────────────────────────────────────────┘
```

---

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- A free [Groq API key](https://console.groq.com/)

### 1. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
# The .env file already contains a demo key. To use your own:
# GROQ_API_KEY=your_groq_api_key_here

# Seed demo data (optional — recommended for demo)
python seed_data.py

# Start the FastAPI server
uvicorn main:app --reload --port 8000
```

API docs available at: **http://localhost:8000/docs**

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open: **http://localhost:5173**

---


## Project Structure

```
crm-hcp-module/
├── backend/
│   ├── main.py          # FastAPI app & routes
│   ├── agent.py         # LangGraph agent & 5 tools
│   ├── models.py        # SQLAlchemy DB models
│   ├── schemas.py       # Pydantic schemas
│   ├── database.py      # DB engine & session
│   ├── seed_data.py     # Demo data seeder
│   ├── requirements.txt # Python dependencies
│   └── .env             # GROQ_API_KEY
└── frontend/
    ├── src/
    │   ├── App.jsx                       # Main layout
    │   ├── components/
    │   │   ├── ChatInterface.jsx         # AI chat panel
    │   │   ├── InteractionForm.jsx       # Structured form
    │   │   └── ToolsDemo.jsx             # 5-tool demo panel
    │   ├── store/
    │   │   ├── index.js                  # Redux store
    │   │   └── slices/
    │   │       ├── chatSlice.js          # Chat state
    │   │       └── interactionSlice.js   # Interaction state
    │   └── index.css                     # Design system
    └── package.json
```




