"""
Chat Router — Chat endpoint (mock for now, real in Step 5)
===========================================================

🎓 NOTE: Abhi ye same mock logic use karta hai jo frontend mein tha.
   Step 5 (Orchestrator) mein hum isko real LLM + tool calling se replace karenge.
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter

from app.models.chat import ChatRequest, ChatMessage

router = APIRouter(prefix="/api/chat", tags=["Chat"])


def _pick_scenario(text: str) -> dict:
    """
    Same logic as frontend's pickScenario — keyword match karke
    fake response generate karta hai.

    🎓 NOTE: Ye temporary hai! Step 5 mein Orchestrator isko replace karega
       with real LLM-based routing.
    """
    lower = text.lower()

    if any(w in lower for w in ["search", "news", "research"]):
        return {
            "tool": "http.fetch",
            "skill": "Web Search",
            "response": "I searched the web and found several relevant sources. Here's a concise summary with the key points and citations you can follow up on.",
        }
    if any(w in lower for w in ["review", "pr", "diff", "code"]):
        return {
            "tool": "github.get_file_contents",
            "skill": "Code Review",
            "response": "I pulled the diff and reviewed it. I found one blocking issue (missing input validation) and two minor style suggestions. Want the full breakdown?",
        }
    if any(w in lower for w in ["sql", "query", "data", "metric"]):
        return {
            "tool": "postgres.query",
            "skill": "SQL Analyst",
            "response": "I ran the query against the analytics database and charted the results. Weekly active users trended up 12% over the period.",
        }
    if any(w in lower for w in ["doc", "readme"]):
        return {
            "tool": "filesystem.read_file",
            "skill": "Doc Writer",
            "response": "I read through the relevant source files and drafted structured documentation covering setup, usage, and the public API.",
        }
    return {
        "tool": "filesystem.list_directory",
        "skill": "General Reasoning",
        "response": "Here's how I'd approach that. Let me know if you'd like me to delegate this to a specialized sub-agent or take it further.",
    }


@router.post("", response_model=ChatMessage)
async def chat(body: ChatRequest):
    """
    POST /api/chat
    User ka message receive karta hai, mock response return karta hai.

    🎓 FLOW (abhi mock):
       1. User message aata hai
       2. Keyword se scenario match hota hai
       3. Fake tool call + response return hota hai

    🎓 FLOW (Step 5 ke baad real):
       1. User message aata hai
       2. Orchestrator LLM ko skills/tools/agents ka context deta hai
       3. LLM decide karta hai kaunsa tool/agent call karna hai
       4. Tool call hota hai, result aata hai
       5. Final response user ko jaata hai (streamed via SSE)
    """
    scenario = _pick_scenario(body.message)
    now = datetime.now(timezone.utc).isoformat()

    return ChatMessage(
        id=f"m-{uuid.uuid4().hex[:8]}",
        role="agent",
        content=scenario["response"],
        timestamp=now,
        toolCalls=[
            {
                "id": f"tc-{uuid.uuid4().hex[:8]}",
                "name": scenario["tool"],
                "status": "success",
                "summary": f"{scenario['skill']} completed",
            }
        ],
    )
