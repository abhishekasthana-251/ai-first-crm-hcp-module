# AI-First CRM HCP Module
A full-stack, production-grade AI-powered CRM module for pharmaceutical field representatives to log and manage Healthcare Professional (HCP) interactions via a **structured form** or **conversational AI chat interface**.

---

## 📋 Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [LangGraph Agent & Tools](#langgraph-agent--tools)
- [Project Structure](#project-structure)
- [Setup & Running](#setup--running)
- [Feature Walkthrough](#feature-walkthrough)

---

## Overview

This module allows pharma field reps to:
1. **Log HCP interactions** via a structured form with AI enrichment (auto-summary, sentiment scoring, entity extraction)
2. **Log interactions conversationally** using a natural language AI chat interface
3. **View/edit/delete** past interactions with full history
4. **Receive AI-generated follow-up plans** and territory performance analytics

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                        REACT FRONTEND (Port 3000)                  │
│  Redux Store  ←→  LogInteractionScreen  ←→  ChatInterface          │
│  (interactions, hcps, chat, ui slices)     (Structured Form / AI)  │
└───────────────────────┬────────────────────────────────────────────┘
                        │ REST / JSON
┌───────────────────────▼────────────────────────────────────────────┐
│                      FASTAPI BACKEND (Port 8000)                   │
│  /api/interactions  /api/hcps  /api/agent/chat                     │
└───────────────────────┬────────────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────────────────────────────────┐
│                   LANGGRAPH AI AGENT                                │
│  StateGraph: START → model_node ⇄ tools_node → END                │
│  Tools: log_interaction, edit_interaction, get_hcp_history,        │
│         generate_followup_plan, analyze_territory_performance       │
└───────────────────────┬────────────────────────────────────────────┘
                        │  ChatGroq (gemma2-9b-it)
┌───────────────────────▼────────────────────────────────────────────┐
│           GROQ API — gemma2-9b-it / llama-3.3-70b-versatile        │
└────────────────────────────────────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────────────────────────────────┐
│                SQLite / PostgreSQL Database                         │
│        Tables: hcps, interactions, chat_messages                   │
└────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Redux Toolkit, Axios |
| **State Management** | Redux (4 slices: interactions, hcps, chat, ui) |
| **Backend** | Python 3.11+, FastAPI, Uvicorn |
| **AI Agent Framework** | **LangGraph** (StateGraph with tool-calling loop) |
| **LLM** | **Groq — gemma2-9b-it** (primary), llama-3.3-70b-versatile (fallback) |
| **Database** | SQLite (dev) / PostgreSQL (prod) via SQLAlchemy |
| **Font** | Google Inter |

---

## LangGraph Agent & Tools

### Agent Role
The LangGraph agent (`hcp_agent.py`) orchestrates a **ReAct-style loop**: the LLM receives the user's natural language message, decides which tool to call, executes it against the database, and synthesizes a professional response. The graph uses:

```
START → call_model → [has_tool_calls?] → call_tools → call_model → END
```

### 5 Agent Tools

#### 1. 🗒️ `log_interaction` *(Required)*
Captures new HCP interaction data from natural language or structured input. Uses Groq LLM to:
- Auto-generate a professional 2-sentence summary
- Extract key entities (products, action items, topics)
- Score sentiment (0.0–1.0)
- Identify HCP interest level and concerns raised

**Example:** *"Visited Dr. Chen today, she was very interested in Cardiomax and asked for samples"* → Creates full interaction record with AI insights.

#### 2. ✏️ `edit_interaction` *(Required)*
Allows reps to modify any field of a logged interaction. When `notes` is updated, the LLM **re-runs enrichment** to refresh the summary, sentiment score, and AI insights automatically.

**Example:** *"Edit interaction #3, change outcome to positive"*

#### 3. 📋 `get_hcp_history`
Retrieves the chronological interaction history for any HCP. Includes type, outcome, AI summary, and sentiment trends — helping reps review engagement patterns before a visit.

**Example:** *"Show me all interactions with Dr. Patel"*

#### 4. 🗓️ `generate_followup_plan`
Analyzes an HCP's recent interaction history and uses Groq LLM to generate:
- Recommended follow-up timing
- Priority level (high/medium/low)
- Personalized talking points (3 bullets)
- Products to highlight based on past discussions
- Strategic engagement recommendation

**Example:** *"Generate a follow-up plan for Dr. Rodriguez"*

#### 5. 📊 `analyze_territory_performance`
Aggregates interaction data across the entire territory (or a specific one) and returns:
- Total interactions, positive rate, follow-up count
- Average AI sentiment score
- Outcome distribution
- Top 5 most-engaged HCPs
- AI-generated territory optimization recommendation

**Example:** *"Analyze my territory performance"*

---

## Project Structure

```
crm-hcp/
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI app entry
│   │   ├── agents/
│   │   │   └── hcp_agent.py           # LangGraph agent + 5 tools
│   │   ├── db/
│   │   │   └── database.py            # SQLAlchemy models + session
│   │   ├── models/
│   │   │   └── schemas.py             # Pydantic schemas
│   │   └── routes/
│   │       ├── interactions.py        # CRUD endpoints
│   │       ├── agent.py               # /agent/chat endpoint
│   │       └── hcps.py               # HCP endpoints + seed data
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/
    ├── public/index.html
    ├── src/
    │   ├── App.js                     # Root component + Provider
    │   ├── api/api.js                 # Axios instance
    │   ├── store/
    │   │   ├── store.js               # Redux configureStore
    │   │   ├── interactionsSlice.js   # CRUD + async thunks
    │   │   ├── hcpSlice.js            # HCP list
    │   │   ├── chatSlice.js           # Chat history + send
    │   │   └── uiSlice.js             # Tab/view/notification
    │   ├── components/
    │   │   ├── Sidebar.js             # Navigation sidebar
    │   │   ├── LogInteractionScreen.js # Main screen (form/chat toggle)
    │   │   ├── LogForm.js             # Structured form with AI analysis
    │   │   ├── ChatInterface.js       # Conversational AI interface
    │   │   ├── InteractionPanel.js    # Right sidebar list + edit
    │   │   ├── InteractionHistory.js  # Full history table view
    │   │   └── Dashboard.js          # Stats + charts
    │   └── styles/global.css          # Design system (Inter font)
    ├── package.json
    └── .env.example
```

---

## Setup & Running

### Prerequisites
- Python 3.11+
- Node.js 18+
- A **Groq API key** from https://console.groq.com (free tier available)

### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your GROQ_API_KEY

# Run the server
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.  
Interactive docs at `http://localhost:8000/docs`.

**Database**: SQLite by default (creates `crm_hcp.db` automatically).  
For PostgreSQL, update `DATABASE_URL` in `.env`:
```
DATABASE_URL=postgresql://user:password@localhost:5432/crm_hcp
```

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Default: REACT_APP_API_URL=http://localhost:8000/api

# Start development server
npm start
```

The app will open at `http://localhost:3000`.

### 3. Quick Start (both together)

```bash
# Terminal 1 - Backend
cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000

# Terminal 2 - Frontend
cd frontend && npm install && npm start
```

---

## Feature Walkthrough

### Log Interaction Screen (Main Screen)

Two modes toggled via the **tab switcher** in the top bar:

#### Structured Form Mode
- Select HCP from dropdown (pre-seeded with 5 demo HCPs)
- Fill interaction type, date, duration, location, products
- Write detailed notes — click **"AI Analyze"** to get instant AI insights:
  - Auto-generated summary
  - Sentiment score with visual bar
  - Key topics and action items
- Set outcome and follow-up date
- Submit → saved to DB, list refreshes

#### AI Chat Mode
- Type any natural language description
- Agent uses LangGraph tools to:
  - Parse intent → select correct tool
  - Execute against DB
  - Return formatted response
- Quick suggestion chips for common queries
- Action badge shows which tool was invoked

### Interaction History
- Searchable, filterable table of all interactions
- Click edit (✎) to load into form for editing
- Sentiment bars and outcome badges for quick scan

### Dashboard
- KPI cards: total, positive rate, follow-ups, avg sentiment
- Outcome distribution bar chart
- Interaction type breakdown
- Top 5 most-engaged HCPs

---

## AI Design Decisions

| Decision | Rationale |
|---|---|
| **gemma2-9b-it on Groq** | Fast inference (< 1s), free tier, good at instruction following for tool calling |
| **LangGraph StateGraph** | Enables multi-step reasoning: model → tool → model loop handles complex queries naturally |
| **AI enrichment on save** | Every logged interaction gets a professional summary + sentiment score automatically, saving rep time |
| **SQLite default** | Zero-config for evaluation; swap `DATABASE_URL` for Postgres in production |
| **Redux for all state** | Consistent, predictable state across form ↔ chat ↔ history views |

---

## Development Approach

This project was developed using an AI-assisted engineering workflow focused on rapid prototyping, system orchestration, and production-style architecture design.

## Future Improvements

- JWT authentication
- Role-based access control
- Salesforce/Veeva integration
- Real-time notifications
- Cloud deployment (AWS/GCP)
- Multi-agent orchestration
- Vector memory for long-term HCP context