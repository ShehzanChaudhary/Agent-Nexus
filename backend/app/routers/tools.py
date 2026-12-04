"""
Tools Router — CRUD API endpoints for MCP Tool Servers
=======================================================
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.models.tool import ToolCreate, ToolResponse
from app.db.database import (
    db_get_all_tools,
    db_create_tool,
    db_delete_tool,
    db_update_tool_status,
)

router = APIRouter(prefix="/api/tools", tags=["Tools"])


@router.get("", response_model=list[ToolResponse])
async def list_tools():
    """GET /api/tools — Saare registered MCP tool servers return karta hai."""
    return await db_get_all_tools()


@router.post("", response_model=ToolResponse, status_code=201)
async def register_tool(body: ToolCreate):
    """POST /api/tools — Naya MCP server register karta hai."""
    now = datetime.now(timezone.utc).isoformat()
    tool = {
        "id": f"tool-{uuid.uuid4().hex[:7]}",
        "name": body.name,
        "description": body.description,
        "transport": body.transport,
        "endpoint": body.endpoint,
        "status": "disconnected",
        "tools": [],
        "addedAt": now,
    }
    return await db_create_tool(tool)


@router.patch("/{tool_id}/status")
async def toggle_tool_connection(tool_id: str):
    """
    PATCH /api/tools/{tool_id}/status
    Tool server ka status toggle karta hai (connected ↔ disconnected).

    🎓 NOTE: Abhi ye sirf status change karta hai.
       Step 3 mein hum actual MCP connection logic add karenge.
    """
    tools = await db_get_all_tools()
    tool = next((t for t in tools if t["id"] == tool_id), None)
    if tool is None:
        raise HTTPException(status_code=404, detail="Tool server not found")

    new_status = "disconnected" if tool["status"] == "connected" else "connected"
    await db_update_tool_status(tool_id, new_status)
    return {"id": tool_id, "status": new_status}


@router.delete("/{tool_id}", status_code=200)
async def remove_tool(tool_id: str):
    """DELETE /api/tools/{tool_id} — Tool server remove karta hai."""
    deleted = await db_delete_tool(tool_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Tool server not found")
    return {"detail": "Tool server removed"}
