from collections.abc import Sequence

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.agent import Agent, AgentProvider, AgentStatus
from backend.app.services.persistence.base_repository import BaseRepository

MAX_ERROR_LENGTH = 500


class AgentRepository(BaseRepository[Agent]):
    def __init__(self) -> None:
        super().__init__(Agent)

    async def get_by_name(self, session: AsyncSession, name: str) -> Agent | None:
        result = await session.execute(select(Agent).where(Agent.name == name))
        return result.scalar_one_or_none()

    async def get_default(self, session: AsyncSession) -> Agent | None:
        result = await session.execute(
            select(Agent)
            .where(Agent.is_default.is_(True))
            .order_by(Agent.updated_at.desc(), Agent.id)
            .limit(1)
        )
        return result.scalars().first()

    async def list_agents(
        self,
        session: AsyncSession,
        *,
        provider: AgentProvider | None = None,
        status: AgentStatus | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> Sequence[Agent]:
        where = []
        if provider is not None:
            where.append(Agent.provider == provider)
        if status is not None:
            where.append(Agent.status == status)
        return await self.get_many(session, where=where, offset=offset, limit=limit)

    async def set_default(self, session: AsyncSession, agent: Agent) -> Agent:
        """Makes this agent the **default agent** and removes the default status from **all other agents**, all within a **single transaction**."""
        await session.execute(
            update(Agent)
            .where(Agent.is_default.is_(True), Agent.id != agent.id)
            .values(is_default=False)
        )
        return await self.update(session, agent, {"is_default": True})

    async def set_status(
        self,
        session: AsyncSession,
        agent: Agent,
        status: AgentStatus,
        error: str | None = None,
    ) -> Agent:
        """Stores the **health-check result**. The `error` field is stored **only when the status is `ERROR`**."""
        last_error = None
        if status is AgentStatus.ERROR:
            last_error = (error or "Unknown error")[:MAX_ERROR_LENGTH]
        return await self.update(
            session, agent, {"status": status, "last_error": last_error}
        )

agent_repository = AgentRepository()