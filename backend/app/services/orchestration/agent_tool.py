import re
from typing import Any
from uuid import UUID

from backend.app.adapters.agent_providers.aws_bedrock import AwsBedrockClient
from backend.app.adapters.agent_providers.azure_foundry import AzureFoundryClient
from backend.app.adapters.agent_providers.base import AgentInvocationError, AgentProviderClient
from backend.app.adapters.agent_providers.custom_http import CustomHttpClient
from backend.app.adapters.agent_providers.openai_assistants import OpenAiAssistantsClient
from backend.app.models.agent import Agent, AgentProvider
from backend.app.models.tool_call_log import ToolSourceType
from backend.app.services.orchestration.tool_registry import Tool

_SANITIZE_PATTERN = re.compile(r"[^a-zA-Z0-9_-]")

PROVIDER_CLIENTS: dict[AgentProvider, AgentProviderClient] = {
    AgentProvider.AZURE_AI_FOUNDRY: AzureFoundryClient(),
    AgentProvider.AWS_BEDROCK: AwsBedrockClient(),
    AgentProvider.OPENAI: OpenAiAssistantsClient(),
    AgentProvider.CUSTOM: CustomHttpClient(),
}


def build_tool_name(agent_name: str) -> str:
    slug = _SANITIZE_PATTERN.sub("_", agent_name.strip().lower())[:56]
    return f"agent_{slug}"[:64]


class RemoteAgentTool(Tool):
    """Ek connected remote agent (Azure/Bedrock/OpenAI/custom) ka wrapper. Stateless -
    khud koi connection nahi rakhta, MCP ke ulat. Decrypted endpoint/headers register
    hote waqt hi le liye jaate hain (connect flow), taaki har call par dobara decrypt
    na karna pade. Agent ki config badle to reconnect zaroori hai (MCP jaisa hi rule)."""

    def __init__(self, agent: Agent, decrypted_headers: dict[str, str]) -> None:
        self.name = build_tool_name(agent.name)
        self.description = agent.description or f"Delegate a task to the remote agent {agent.name!r}."
        self.parameters: dict[str, Any] = {
            "type": "object",
            "properties": {
                "message": {
                    "type": "string",
                    "description": "The task or question to send to this agent.",
                }
            },
            "required": ["message"],
        }
        self.source_type = ToolSourceType.AGENT
        self.source_id: UUID | None = agent.id
        self.source_name = agent.name
        self._client = PROVIDER_CLIENTS[agent.provider]
        self._endpoint_url = agent.endpoint_url
        self._headers = decrypted_headers

    async def run(self, arguments: dict[str, Any]) -> str:
        message = arguments.get("message")
        if not isinstance(message, str) or not message.strip():
            raise ValueError("'message' must be a non-empty string.")

        try:
            return await self._client.invoke(
                message, endpoint_url=self._endpoint_url, headers=self._headers
            )
        except AgentInvocationError as exc:
            raise ValueError(str(exc)) from exc