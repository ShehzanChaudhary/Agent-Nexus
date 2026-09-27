from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.mcp_server import McpServer, McpServerStatus, McpTransport
from backend.app.services.persistence.base_repository import BaseRepository

MAX_ERROR_LENGTH = 500


class McpServerRepository(BaseRepository[McpServer]):
    def __init__(self) -> None:
        super().__init__(McpServer)

    async def get_by_name(self, session: AsyncSession, name: str) -> McpServer | None:
        result = await session.execute(select(McpServer).where(McpServer.name == name))
        return result.scalar_one_or_none()

    async def list_servers(
        self,
        session: AsyncSession,
        *,
        transport: McpTransport | None = None,
        status: McpServerStatus | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> Sequence[McpServer]:
        where = []
        if transport is not None:
            where.append(McpServer.transport == transport)
        if status is not None:
            where.append(McpServer.status == status)
        return await self.get_many(session, where=where, offset=offset, limit=limit)

    async def list_connected(self, session: AsyncSession) -> Sequence[McpServer]:
        """For building the **Hub’s tool list**: include only **connected servers**, with all their fields, including `tools_cache`, since that contains the **actual tool list**."""
        return await self.list_servers(session, status=McpServerStatus.CONNECTED, limit=200)

    async def set_status(
        self,
        session: AsyncSession,
        server: McpServer,
        status: McpServerStatus,
        error: str | None = None,
    ) -> McpServer:
        """Stores the **result of the connection attempt**. The `error` field is stored **only when the status is `ERROR`**."""
        last_error = None
        if status is McpServerStatus.ERROR:
            last_error = (error or "Unknown error")[:MAX_ERROR_LENGTH]
        return await self.update(
            session, server, {"status": status, "last_error": last_error}
        )

    async def update_tools_cache(
        self, session: AsyncSession, server: McpServer, tools: list[dict]
    ) -> McpServer:
        """Saves a **snapshot of the tools returned by `tools/list`** in `tools_cache` (as defined in File 6)."""
        return await self.update(session, server, {"tools_cache": tools})

mcp_server_repository = McpServerRepository()