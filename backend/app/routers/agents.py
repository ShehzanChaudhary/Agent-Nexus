"""
Agents Router — CRUD API endpoints for External Agents
========================================================
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.models.agent import AgentCreate, AgentUpdate, AgentResponse
from app.db.database import (
    db_get_all_agents,
    db_create_agent,
    db_update_agent,
    db_delete_agent,
    db_set_default_agent,
)

router = APIRouter(prefix="/api/agents", tags=["Agents"])


@router.get("", response_model=list[AgentResponse])
async def list_agents():
    """GET /api/agents — Saare connected agents return karta hai."""
    return await db_get_all_agents()


@router.post("", response_model=AgentResponse, status_code=201)
async def connect_agent(body: AgentCreate):
    """POST /api/agents — Naya agent connect karta hai."""
    now = datetime.now(timezone.utc).isoformat()
    existing = await db_get_all_agents()

    agent = {
        "id": f"agent-{uuid.uuid4().hex[:7]}",
        "name": body.name,
        "description": body.description,
        "provider": body.provider,
        "endpoint": body.endpoint,
        "headers": [h.model_dump() for h in body.headers],
        "status": "connected",
        "isDefault": len(existing) == 0,  # First agent = default
        "createdAt": now,
    }
    return await db_create_agent(agent)


@router.patch("/{agent_id}", response_model=AgentResponse)
async def update_agent(agent_id: str, body: AgentUpdate):
    """PATCH /api/agents/{agent_id} — Agent config update karta hai."""
    patch = body.model_dump(exclude_none=True)
    if not patch:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Convert headers to serializable format
    if "headers" in patch:
        patch["headers"] = [h.model_dump() if hasattr(h, 'model_dump') else h for h in patch["headers"]]

    result = await db_update_agent(agent_id, patch)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.patch("/{agent_id}/status")
async def toggle_agent_connection(agent_id: str):
    """PATCH /api/agents/{agent_id}/status — Agent status toggle karta hai."""
    agents = await db_get_all_agents()
    agent = next((a for a in agents if a["id"] == agent_id), None)
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")

    new_status = "disconnected" if agent["status"] == "connected" else "connected"
    await db_update_agent(agent_id, {"status": new_status})
    return {"id": agent_id, "status": new_status}


@router.patch("/{agent_id}/default")
async def set_default_agent(agent_id: str):
    """
    PATCH /api/agents/{agent_id}/default
    Is agent ko default chat agent banata hai.
    """
    success = await db_set_default_agent(agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"id": agent_id, "isDefault": True}


@router.delete("/{agent_id}", status_code=200)
async def remove_agent(agent_id: str):
    """DELETE /api/agents/{agent_id} — Agent remove karta hai."""
    deleted = await db_delete_agent(agent_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"detail": "Agent removed"}
