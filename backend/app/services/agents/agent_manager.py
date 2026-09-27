from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.adapters.agent_providers.base import AgentInvocationError
from backend.app.adapters.logger import logger
from backend.app.models.agent import Agent, AgentStatus
from backend.app.services.orchestration.agent_tool import PROVIDER_CLIENTS, RemoteAgentTool
from backend.app.services.orchestration.tool_registry import tool_registry
from backend.app.services.persistence.agent_repository import agent_repository

TEST_MESSAGE = (
    "This is a connection test from AgentHub. Reply with a short acknowledgement."
)


class AgentManager:
    """Remote agents ko tool_registry mein register/unregister karta hai. MCP manager
    ke ulat, koi live connection state yahan store nahi hoti (stateless HTTP calls),
    isliye restart ke baad bhi 'reconnect' ka concept sirf ek test invoke + registry
    mein dobara register karna hai - koi socket/session leak ka masla nahi."""

    async def connect(
        self, session: AsyncSession, agent: Agent, decrypted_headers: dict[str, str]
    ) -> Agent:
        tool_registry.unregister_source(agent.id)  # purana registration (agar tha) hatao

        tool = RemoteAgentTool(agent=agent, decrypted_headers=decrypted_headers)
        try:
            await tool.run({"message": TEST_MESSAGE})
        except ValueError as exc:
            return await agent_repository.update(
                session, agent, {"status": AgentStatus.ERROR, "last_error": str(exc)[:500]}
            )
        except Exception:
            logger.exception("Unexpected error connecting to agent %s", agent.name)
            return await agent_repository.update(
                session,
                agent,
                {"status": AgentStatus.ERROR, "last_error": "Unexpected connection error."},
            )

        tool_registry.register(tool)
        return await agent_repository.update(
            session, agent, {"status": AgentStatus.CONNECTED, "last_error": None}
        )

    async def disconnect(self, session: AsyncSession, agent: Agent, *, set_status: bool = True) -> Agent:
        tool_registry.unregister_source(agent.id)
        if set_status:
            return await agent_repository.update(session, agent, {"status": AgentStatus.DISCONNECTED})
        return agent


agent_manager = AgentManager()