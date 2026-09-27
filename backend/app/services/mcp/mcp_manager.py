import asyncio
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.adapters.logger import logger
from backend.app.adapters.mcp_client import CONNECT_TIMEOUT_SECONDS, McpConnection, McpConnectionError
from backend.app.core.security import credential_cipher
from backend.app.models.mcp_server import McpServer, McpServerStatus
from backend.app.services.orchestration.mcp_tool import McpTool
from backend.app.services.orchestration.tool_registry import tool_registry
from backend.app.services.persistence.mcp_server_repository import mcp_server_repository

class McpManager:
    """It keeps live MCP connections in process memory. The database stores only the connection status and tools cache.
    There is one shared instance across the entire application.
    When the application restarts, all live connections are lost. The MCP servers must then be connected again manually or through a startup reconnect mechanism"""

    def __init__(self) -> None:
        self._connections: dict[UUID, McpConnection] = {}

    async def connect(self, session: AsyncSession, server: McpServer) -> McpServer:
        await self.disconnect(session, server, set_status=False)

        try:
            secrets = await credential_cipher.decrypt(server.encrypted_secrets)
            connection = await asyncio.wait_for(McpConnection.connect(server, secrets), timeout=CONNECT_TIMEOUT_SECONDS)
            mcp_tools = await connection.list_tools()
        except (McpConnectionError, TimeoutError) as exc:
            message = str(exc) if isinstance(exc, McpConnectionError) else "Connection Timed Out"
            return await mcp_server_repository.set_status(session, server, McpServerStatus.ERROR, message)
        except Exception:
            logger.exception("Unexpected error connecting to MCP server %s", server.name)
            return await mcp_server_repository.set_status(
                session, server, McpServerStatus.ERROR, "Unexpected connection error."
            )

        self._connections[server.id] = connection
        for definition in mcp_tools:
            tool_registry.register(McpTool(server=server, definition=definition))

        cache = [
            {"name": t.name, "description": t.description, "inputSchema": t.input_schema}
            for t in mcp_tools
        ]
        server = await mcp_server_repository.update_tools_cache(session, server, cache)
        return await mcp_server_repository.set_status(session, server, McpServerStatus.CONNECTED)

    async def disconnect(
        self, session: AsyncSession, server: McpServer, *, set_status: bool = True
    ) -> McpServer:
        connection = self._connections.pop(server.id, None)
        if connection is not None:
            await connection.close()
        tool_registry.unregister_source(server.id)
        if set_status:
            return await mcp_server_repository.set_status(session, server, McpServerStatus.DISCONNECTED)
        return server

    def get_connection(self, server_id: UUID) -> McpConnection | None:
        return self._connections.get(server_id)

mcp_manager = McpManager()