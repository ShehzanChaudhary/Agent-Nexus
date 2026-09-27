import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.exceptions import NotFoundError
from backend.app.core.security import credential_cipher
from backend.app.models.agent import Agent, AgentProvider, AgentStatus
from backend.app.schemas.agent import AgentCreate, AgentRead, AgentUpdate
from backend.app.services.persistence.agent_repository import agent_repository
from backend.app.services.agents.agent_manager import agent_manager

MASKED_VALUE = "********"


class AgentService:
    """Agents ka business logic: encryption, masking, default-agent rule.
    Route yahi bulata hai, repository ko seedha kabhi nahi."""

    async def connect(self, session: AsyncSession, agent_id: uuid.UUID) -> AgentRead:
        agent = await agent_repository.get_or_raise(session, agent_id)
        decrypted = await credential_cipher.decrypt(agent.encrypted_headers)
        agent = await agent_manager.connect(session, agent, decrypted)
        await session.commit()
        return await self._to_read(agent)

    async def disconnect(self, session: AsyncSession, agent_id: uuid.UUID) -> AgentRead:
        agent = await agent_repository.get_or_raise(session, agent_id)
        agent = await agent_manager.disconnect(session, agent)
        await session.commit()
        return await self._to_read(agent)

    async def create(self, session: AsyncSession, data: AgentCreate) -> AgentRead:
        encrypted = await credential_cipher.encrypt(data.headers)
        agent = Agent(
            name=data.name,
            description=data.description,
            provider=data.provider,
            endpoint_url=data.endpoint_url,
            encrypted_headers=encrypted,
        )
        agent = await agent_repository.add(session, agent)

        if data.is_default:
            agent = await agent_repository.set_default(session, agent)

        await session.commit()
        return await self._to_read(agent, decrypted_headers=data.headers)

    async def get(self, session: AsyncSession, agent_id: uuid.UUID) -> AgentRead:
        agent = await agent_repository.get_or_raise(session, agent_id)
        return await self._to_read(agent)

    async def list(
        self,
        session: AsyncSession,
        *,
        provider: AgentProvider | None = None,
        status: AgentStatus | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> list[AgentRead]:
        agents = await agent_repository.list_agents(
            session, provider=provider, status=status, offset=offset, limit=limit
        )
        return [await self._to_read(a) for a in agents]

    async def update(
        self, session: AsyncSession, agent_id: uuid.UUID, data: AgentUpdate
    ) -> AgentRead:
        agent = await agent_repository.get_or_raise(session, agent_id)
        values = data.model_dump(exclude_unset=True, exclude={"is_default", "headers"})

        if "headers" in data.model_fields_set:
            values["encrypted_headers"] = await self._resolve_headers_for_update(
                agent, data.headers
            )

        if values:
            agent = await agent_repository.update(session, agent, values)

        if "is_default" in data.model_fields_set:
            if data.is_default:
                agent = await agent_repository.set_default(session, agent)
            else:
                agent = await agent_repository.update(session, agent, {"is_default": False})

        await session.commit()
        return await self._to_read(agent)

    async def delete(self, session: AsyncSession, agent_id: uuid.UUID) -> None:
        agent = await agent_repository.get_or_raise(session, agent_id)
        await agent_manager.disconnect(session, agent, set_status=False)
        await agent_repository.delete_by_id(session, agent_id)
        await session.commit()

    # --------------------------------------------------------- internal

    async def _resolve_headers_for_update(
        self, agent: Agent, new_headers: dict[str, str]
    ) -> str | None:
        """UI edit form mein jo value badli hi nahi, wo `********` hi aayegi.
        Wahan purani decrypted value wapas rakhni hai, `********` ko asli key ki tarah save nahi karna."""
        existing = await credential_cipher.decrypt(agent.encrypted_headers)
        resolved = {
            name: (existing.get(name, "") if value == MASKED_VALUE else value)
            for name, value in new_headers.items()
        }
        return await credential_cipher.encrypt(resolved)

    async def _to_read(
        self, agent: Agent, decrypted_headers: dict[str, str] | None = None
    ) -> AgentRead:
        headers = (
            decrypted_headers
            if decrypted_headers is not None
            else await credential_cipher.decrypt(agent.encrypted_headers)
        )
        return AgentRead.from_agent(agent, headers)

agent_service = AgentService()