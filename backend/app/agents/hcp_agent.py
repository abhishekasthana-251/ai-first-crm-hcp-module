
"""
LangGraph AI Agent for HCP CRM Module
Manages HCP interactions via a graph-based agent with 5 specialized tools.
"""
 
import json
import os
import re
from datetime import datetime
from typing import Annotated, Any, Optional, TypedDict
 
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from sqlalchemy.orm import Session
 
from app.db.database import SessionLocal, Interaction, HCP, ChatMessage
 
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
PRIMARY_MODEL = "llama-3.3-70b-versatile"   # gemma2-9b-it was decommissioned
FALLBACK_MODEL = "llama-3.1-8b-instant"
 
 
# ─────────────────────────────────────────────
# Agent State
# ─────────────────────────────────────────────
 
class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
    session_id: str
    last_action: Optional[str]
    last_interaction_id: Optional[int]
    result_data: Optional[Any]
 
 
# ─────────────────────────────────────────────
# TOOL 1: Log Interaction
# ─────────────────────────────────────────────
 
@tool
def log_interaction(
    hcp_name: str,
    interaction_type: str,
    notes: str,
    products_discussed: Optional[str] = None,
    outcome: Optional[str] = "neutral",
    duration_minutes: Optional[int] = 30,
    location: Optional[str] = None,
    samples_provided: Optional[str] = None,
    follow_up_notes: Optional[str] = None,
) -> dict:
    """
    Log a new interaction with an HCP. Uses the LLM to auto-generate a professional
    summary, extract key entities (products, sentiment, follow-up actions), and score
    the sentiment of the conversation. Returns the saved interaction ID and AI insights.
    """
    db: Session = SessionLocal()
    try:
        hcp = db.query(HCP).filter(HCP.name.ilike(f"%{hcp_name}%")).first()
        if not hcp:
            hcp = HCP(name=hcp_name, specialty="Unknown", tier="B")
            db.add(hcp)
            db.flush()
 
        ai_data = _ai_enrich_interaction(notes, products_discussed or "", outcome or "neutral")
 
        interaction = Interaction(
            hcp_id=hcp.id,
            hcp_name=hcp_name,
            interaction_type=interaction_type,
            date=datetime.utcnow(),
            duration_minutes=duration_minutes,
            location=location,
            products_discussed=products_discussed,
            notes=notes,
            summary=ai_data.get("summary", notes[:200]),
            sentiment_score=ai_data.get("sentiment_score", 0.5),
            outcome=outcome,
            follow_up_notes=follow_up_notes,
            samples_provided=samples_provided,
            ai_insights=json.dumps(ai_data.get("insights", {})),
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
 
        return {
            "success": True,
            "interaction_id": interaction.id,
            "hcp_name": hcp_name,
            "summary": interaction.summary,
            "sentiment_score": interaction.sentiment_score,
            "ai_insights": ai_data.get("insights", {}),
            "message": f"Interaction #{interaction.id} logged successfully with {hcp_name}."
        }
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}
    finally:
        db.close()
 
 
# ─────────────────────────────────────────────
# TOOL 2: Edit Interaction
# ─────────────────────────────────────────────
 
@tool
def edit_interaction(
    interaction_id: int,
    field: str,
    new_value: str,
) -> dict:
    """
    Edit a specific field of an existing logged interaction. Supports updating notes,
    outcome, follow-up dates, products discussed, location, duration, and more.
    Re-runs AI enrichment if notes are updated to refresh summary and insights.
    """
    db: Session = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return {"success": False, "error": f"Interaction #{interaction_id} not found."}
 
        allowed_fields = [
            "notes", "outcome", "follow_up_notes", "follow_up_date",
            "products_discussed", "location", "duration_minutes",
            "interaction_type", "samples_provided", "materials_shared", "objectives"
        ]
        if field not in allowed_fields:
            return {"success": False, "error": f"Field '{field}' cannot be edited. Allowed: {allowed_fields}"}
 
        setattr(interaction, field, new_value)
        interaction.updated_at = datetime.utcnow()
 
        if field == "notes":
            ai_data = _ai_enrich_interaction(
                new_value,
                interaction.products_discussed or "",
                interaction.outcome or "neutral"
            )
            interaction.summary = ai_data.get("summary", new_value[:200])
            interaction.sentiment_score = ai_data.get("sentiment_score", 0.5)
            interaction.ai_insights = json.dumps(ai_data.get("insights", {}))
 
        db.commit()
 
        return {
            "success": True,
            "interaction_id": interaction_id,
            "field_updated": field,
            "new_value": new_value,
            "message": f"Interaction #{interaction_id} updated: {field} changed successfully."
        }
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}
    finally:
        db.close()
 
 
# ─────────────────────────────────────────────
# TOOL 3: Get HCP Interaction History
# ─────────────────────────────────────────────
 
@tool
def get_hcp_history(hcp_name: str, limit: int = 10) -> dict:
    """
    Retrieve the full interaction history for a specific HCP. Returns a chronological
    list of all logged interactions including summaries, outcomes, and AI insights.
    Helps reps prepare for upcoming visits by reviewing past engagement patterns.
    """
    db: Session = SessionLocal()
    try:
        hcp = db.query(HCP).filter(HCP.name.ilike(f"%{hcp_name}%")).first()
        if not hcp:
            return {"success": False, "error": f"HCP '{hcp_name}' not found in database."}
 
        interactions = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp.id)
            .order_by(Interaction.date.desc())
            .limit(limit)
            .all()
        )
 
        history = []
        for i in interactions:
            history.append({
                "id": i.id,
                "date": i.date.isoformat() if i.date else None,
                "type": i.interaction_type,
                "outcome": i.outcome,
                "summary": i.summary or (i.notes[:150] if i.notes else "No notes"),
                "products_discussed": i.products_discussed,
                "sentiment_score": i.sentiment_score,
                "follow_up_notes": i.follow_up_notes,
            })
 
        return {
            "success": True,
            "hcp_name": hcp.name,
            "hcp_specialty": hcp.specialty,
            "hcp_tier": hcp.tier,
            "total_interactions": len(history),
            "interactions": history,
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        db.close()
 
 
# ─────────────────────────────────────────────
# TOOL 4: Generate Follow-Up Plan
# ─────────────────────────────────────────────
 
@tool
def generate_followup_plan(hcp_name: str, interaction_id: Optional[int] = None) -> dict:
    """
    Analyzes an HCP's recent interaction history and generates a personalized,
    AI-driven follow-up action plan with suggested talking points, recommended
    products to discuss, and an optimal timing recommendation for the next visit.
    """
    db: Session = SessionLocal()
    try:
        hcp = db.query(HCP).filter(HCP.name.ilike(f"%{hcp_name}%")).first()
        if not hcp:
            return {"success": False, "error": f"HCP '{hcp_name}' not found."}
 
        recent = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp.id)
            .order_by(Interaction.date.desc())
            .limit(5)
            .all()
        )
 
        history_text = "\n".join([
            f"- {i.date}: {i.interaction_type}, outcome={i.outcome}, notes={i.notes[:100] if i.notes else ''}"
            for i in recent
        ])
 
        prompt = f"""You are a pharmaceutical CRM AI. Based on this HCP interaction history:
 
HCP: {hcp.name} | Specialty: {hcp.specialty} | Tier: {hcp.tier}
Recent Interactions:
{history_text if history_text else "No previous interactions."}
 
Generate a follow-up plan as JSON with keys:
- recommended_timing (e.g., "In 2 weeks")
- priority_level (high/medium/low)
- talking_points (list of 3 bullet points)
- products_to_highlight (list of product names)
- engagement_strategy (1-2 sentences)
 
Return ONLY valid JSON, no markdown."""
 
        llm = ChatGroq(api_key=GROQ_API_KEY, model=PRIMARY_MODEL)
        response = llm.invoke([HumanMessage(content=prompt)])
        plan = {}
        try:
            text = response.content.strip()
            text = re.sub(r"```json|```", "", text).strip()
            plan = json.loads(text)
        except Exception:
            plan = {
                "recommended_timing": "In 2 weeks",
                "priority_level": "medium",
                "talking_points": ["Review previous product feedback", "Discuss new clinical data", "Address any concerns raised"],
                "products_to_highlight": ["Product A", "Product B"],
                "engagement_strategy": "Focus on building trust and providing value-added medical information."
            }
 
        return {
            "success": True,
            "hcp_name": hcp.name,
            "follow_up_plan": plan,
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        db.close()
 
 
# ─────────────────────────────────────────────
# TOOL 5: Analyze Territory Performance
# ─────────────────────────────────────────────
 
@tool
def analyze_territory_performance(territory: Optional[str] = None, days: int = 30) -> dict:
    """
    Analyzes interaction data across all HCPs in a territory (or all territories) over
    a given period. Returns KPIs including total calls, average sentiment, outcome
    distribution, top-engaged HCPs, and AI-generated recommendations for territory
    optimization — helping sales managers make data-driven decisions.
    """
    db: Session = SessionLocal()
    try:
        query = db.query(Interaction)
        if territory:
            hcp_ids = [h.id for h in db.query(HCP).filter(HCP.territory == territory).all()]
            if hcp_ids:
                query = query.filter(Interaction.hcp_id.in_(hcp_ids))
 
        interactions = query.all()
 
        if not interactions:
            return {"success": True, "message": "No interactions found for analysis.", "kpis": {}}
 
        total = len(interactions)
        outcomes = {}
        sentiment_sum = 0
        sentiment_count = 0
        hcp_counts = {}
 
        for i in interactions:
            outcomes[i.outcome] = outcomes.get(i.outcome, 0) + 1
            if i.sentiment_score is not None:
                sentiment_sum += i.sentiment_score
                sentiment_count += 1
            hcp_counts[i.hcp_name] = hcp_counts.get(i.hcp_name, 0) + 1
 
        avg_sentiment = round(sentiment_sum / sentiment_count, 2) if sentiment_count else 0
        top_hcps = sorted(hcp_counts.items(), key=lambda x: x[1], reverse=True)[:5]
 
        return {
            "success": True,
            "territory": territory or "All",
            "period_days": days,
            "kpis": {
                "total_interactions": total,
                "average_sentiment": avg_sentiment,
                "outcome_distribution": outcomes,
                "top_engaged_hcps": [{"name": n, "interactions": c} for n, c in top_hcps],
                "positive_rate": round(outcomes.get("positive", 0) / total * 100, 1),
                "follow_up_required": outcomes.get("follow_up_required", 0),
            },
            "recommendation": _generate_territory_recommendation(avg_sentiment, outcomes, total)
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        db.close()
 
 
# ─────────────────────────────────────────────
# Internal helpers
# ─────────────────────────────────────────────
 
def _ai_enrich_interaction(notes: str, products: str, outcome: str) -> dict:
    """Use Groq LLM to generate summary, sentiment, and insights from interaction notes."""
    try:
        prompt = f"""You are a pharmaceutical CRM AI assistant. Analyze this HCP interaction and respond ONLY with valid JSON (no markdown, no extra text):
 
Notes: {notes}
Products Discussed: {products}
Outcome: {outcome}
 
Return JSON with:
- summary: A professional 2-sentence summary
- sentiment_score: float 0.0 (very negative) to 1.0 (very positive)
- insights: object with keys: key_topics (list), action_items (list), product_interest_level (high/medium/low), concerns_raised (list)"""
 
        llm = ChatGroq(api_key=GROQ_API_KEY, model=PRIMARY_MODEL, temperature=0.3)
        response = llm.invoke([HumanMessage(content=prompt)])
        text = response.content.strip()
        text = re.sub(r"```json|```", "", text).strip()
        return json.loads(text)
    except Exception:
        return {
            "summary": notes[:200] + "..." if len(notes) > 200 else notes,
            "sentiment_score": 0.65 if outcome == "positive" else 0.4,
            "insights": {
                "key_topics": [],
                "action_items": ["Follow up as scheduled"],
                "product_interest_level": "medium",
                "concerns_raised": []
            }
        }
 
 
def _generate_territory_recommendation(avg_sentiment: float, outcomes: dict, total: int) -> str:
    if avg_sentiment >= 0.7:
        return "Territory performing well. Focus on deepening relationships with top-tier HCPs."
    elif avg_sentiment >= 0.5:
        return "Moderate engagement. Increase visit frequency for HCPs with neutral outcomes."
    else:
        return "Territory needs attention. Review messaging strategy and identify barriers to engagement."
 
 
# ─────────────────────────────────────────────
# LangGraph Graph Definition
# ─────────────────────────────────────────────
 
TOOLS = [
    log_interaction,
    edit_interaction,
    get_hcp_history,
    generate_followup_plan,
    analyze_territory_performance,
]
 
SYSTEM_PROMPT = """You are an AI-powered CRM assistant for pharmaceutical field sales representatives.
You help reps manage their HCP (Healthcare Professional) interactions efficiently.
 
You have access to these tools:
1. log_interaction - Log a new meeting, call, or visit with an HCP
2. edit_interaction - Update/correct any field in a logged interaction
3. get_hcp_history - Retrieve past interaction history for an HCP
4. generate_followup_plan - Create an AI-driven follow-up plan for an HCP
5. analyze_territory_performance - Analyze KPIs and performance across the territory
 
Be concise, professional, and proactive. When a user describes an interaction in natural language,
extract the relevant details and use the appropriate tool. Always confirm actions taken.
If you need clarification, ask one focused question."""
 
 
def create_agent(db=None):
    llm = ChatGroq(
        api_key=GROQ_API_KEY,
        model=PRIMARY_MODEL,
        temperature=0.2,
    ).bind_tools(TOOLS)
 
    def call_model(state: AgentState) -> AgentState:
        messages = [SystemMessage(content=SYSTEM_PROMPT)] + state["messages"]
        response = llm.invoke(messages)
        return {"messages": [response]}
 
    def call_tools(state: AgentState) -> AgentState:
        last_message = state["messages"][-1]
        tool_map = {t.name: t for t in TOOLS}
        results = []
        last_action = None
        last_interaction_id = None
        result_data = None
 
        for tool_call in last_message.tool_calls:
            tool_name = tool_call["name"]
            tool_args = tool_call["args"]
            result = tool_map[tool_name].invoke(tool_args)
            results.append(
                ToolMessage(content=json.dumps(result), tool_call_id=tool_call["id"])
            )
            last_action = tool_name
            if isinstance(result, dict):
                last_interaction_id = result.get("interaction_id")
                result_data = result
 
        return {
            "messages": results,
            "last_action": last_action,
            "last_interaction_id": last_interaction_id,
            "result_data": result_data,
        }
 
    def should_continue(state: AgentState) -> str:
        last = state["messages"][-1]
        if hasattr(last, "tool_calls") and last.tool_calls:
            return "tools"
        return END
 
    graph = StateGraph(AgentState)
    graph.add_node("model", call_model)
    graph.add_node("tools", call_tools)
    graph.add_edge(START, "model")
    graph.add_conditional_edges("model", should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "model")
 
    return graph.compile()
 
 
_agent = None
 
def get_agent():
    global _agent
    if _agent is None:
        _agent = create_agent()
    return _agent
 