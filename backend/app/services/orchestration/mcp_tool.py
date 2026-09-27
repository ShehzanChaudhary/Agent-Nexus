import re
from typing import Any
from uuid import UUID

from backend.app.models.mcp_server import McpServer
from backend.app.models.tool_call_log import ToolSourceType
from backend.app.services.orchestration.tool_registry import Tool

_SANITIZE_PATTERN = re.compile(r"[^a-zA-Z0-9_-]")

def build_tool_name(server_name: str, tool_name: str) -> str:
    """Model-safe name: only letters, digits, underscores, and hyphens. A server slug prefix is ​​used so that
    tools with the same name from two different MCP servers (e.g., 'search' in both) do not clash."""
    slug = _SANITIZE_PATTERN.sub("_", server_name.strip().lower())[:20]
    safe_tool = _SANITIZE_PATTERN.sub("_", tool_name)
    return f"{slug}__{safe_tool}"[:64]

class McpTool(Tool):
    """A wrapper around a tool from an MCP server. It does not maintain its own connection. When run() is called, it looks up the live connection from the connection manager, so that after a disconnect/reconnect, the old McpTool object does not keep using a stale connection."""

    def __init__(self, server: McpServer, definition: Any) -> None:
        self.name = build_tool_name(server.name, definition.name)
        self.description = definition.description or f"{definition.name} (from {server.name})"
        self.parameters = definition.input_schema or {"type": "object", "properties": {}}
        self.source_type = ToolSourceType.MCP
        self.source_id: UUID | None = server.id
        self.source_name = server.name
        self._server_id = server.id
        self._remote_name = definition.name

    async def run(self, arguments: dict[str, Any]) -> str:
        from backend.app.services.mcp.mcp_manager import mcp_manager

        connection = mcp_manager.get_connection(self._server_id)
        if connection is None:
            raise ValueError(f"{self.source_name} is not connected")
        return await connection.call_tool(self._remote_name, arguments)