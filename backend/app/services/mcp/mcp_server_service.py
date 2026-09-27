import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.security import credential_cipher
from backend.app.models.mcp_server import McpServer, McpServerStatus, McpTransport
from backend.app.schemas.mcp_server import (
    McpServerCreate,
    McpServerRead,
    McpServerUpdate,
    validate_env_vars,
    validate_headers,
)
from backend.app.services.persistence.mcp_server_repository import mcp_server_repository
from backend.app.services.mcp.mcp_manager import mcp_manager

MASKED_VALUE = "********"


class McpServerService:
    async def connect(self, session: AsyncSession, server_id: uuid.UUID) -> McpServerRead:
        server = await mcp_server_repository.get_or_raise(session, server_id)
        server = await mcp_manager.connect(session, server)
        await session.commit()
        return await self._to_read(server)

    async def disconnect(self, session: AsyncSession, server_id: uuid.UUID) -> McpServerRead:
        server = await mcp_server_repository.get_or_raise(session, server_id)
        server = await mcp_manager.disconnect(session, server)
        await session.commit()
        return await self._to_read(server)

    async def create(self, session: AsyncSession, data: McpServerCreate) -> McpServerRead:
        encrypted = await credential_cipher.encrypt(data.secrets)
        server = McpServer(
            name=data.name,
            description=data.description,
            transport=data.transport,
            command=data.command,
            url=data.url,
            encrypted_secrets=encrypted,
        )
        server = await mcp_server_repository.add(session, server)
        await session.commit()
        return await self._to_read(server, decrypted_secrets=data.secrets)

    async def get(self, session: AsyncSession, server_id: uuid.UUID) -> McpServerRead:
        server = await mcp_server_repository.get_or_raise(session, server_id)
        return await self._to_read(server)

    async def list(
        self,
        session: AsyncSession,
        *,
        transport: McpTransport | None = None,
        status: McpServerStatus | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> list[McpServerRead]:
        servers = await mcp_server_repository.list_servers(
            session, transport=transport, status=status, offset=offset, limit=limit
        )
        return [await self._to_read(s) for s in servers]

    async def update(
        self, session: AsyncSession, server_id: uuid.UUID, data: McpServerUpdate
    ) -> McpServerRead:
        server = await mcp_server_repository.get_or_raise(session, server_id)
        values = data.model_dump(exclude_unset=True, exclude={"secrets"})

        if "secrets" in data.model_fields_set:
            values["encrypted_secrets"] = await self._resolve_secrets_for_update(
                server, data.secrets
            )

        if values:
            server = await mcp_server_repository.update(session, server, values)

        await session.commit()
        return await self._to_read(server)

    async def delete(self, session: AsyncSession, server_id: uuid.UUID) -> None:
        server = await mcp_server_repository.get_or_raise(session, server_id)
        await mcp_manager.disconnect(session, server, set_status=False)
        await mcp_server_repository.delete_by_id(session, server_id)
        await session.commit()

    # --------------------------------------------------------- internal

    async def _resolve_secrets_for_update(
        self, server: McpServer, new_secrets: dict[str, str]
    ) -> str | None:
        """`********` ko purani value se replace karta hai, aur transport ke hisaab
        se format validate karta hai (File 12: stdio=env vars, sse/http=headers).
        Schema level pe ye check nahi ho sakta, kyunki row ka transport DB mein hai."""
        existing = await credential_cipher.decrypt(server.encrypted_secrets)
        resolved = {
            name: (existing.get(name, "") if value == MASKED_VALUE else value)
            for name, value in new_secrets.items()
        }
        if server.transport is McpTransport.STDIO:
            validate_env_vars(resolved)
        else:
            validate_headers(resolved)
        return await credential_cipher.encrypt(resolved)

    async def _to_read(
        self, server: McpServer, decrypted_secrets: dict[str, str] | None = None
    ) -> McpServerRead:
        secrets = (
            decrypted_secrets
            if decrypted_secrets is not None
            else await credential_cipher.decrypt(server.encrypted_secrets)
        )
        return McpServerRead.from_server(server, secrets)

mcp_server_service = McpServerService()