from dotenv import load_dotenv
import os
load_dotenv()  # MUST be first — loads .env before any other import reads env vars
 
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import interactions, agent, hcps
from app.db.database import create_tables
 
app = FastAPI(title="AI-First CRM HCP Module", version="1.0.0")
 
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
 
@app.on_event("startup")
async def startup():
    create_tables()
 
app.include_router(interactions.router, prefix="/api/interactions", tags=["interactions"])
app.include_router(agent.router, prefix="/api/agent", tags=["agent"])
app.include_router(hcps.router, prefix="/api/hcps", tags=["hcps"])
 
@app.get("/health")
def health():
    key = os.getenv("GROQ_API_KEY", "NOT_FOUND")
    return {
        "status": "ok",
        "groq_key_loaded": key != "NOT_FOUND" and key != "your_groq_api_key_here",
        "groq_key_preview": key[:8] + "..." if len(key) > 8 else "MISSING"
    }
 