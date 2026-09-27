from abc import ABC, abstractmethod

class AgentInvocationError(Exception):
    """The remote agent call failed. The message is **safe to show to the user** and is returned through `last_error` or the **tool result**."""

class AgentProviderClient(ABC):
    """Every provider (Azure AI Foundry, AWS Bedrock, OpenAI Assistants, custom HTTP) implements this same interface.

    It is **stateless**: each call creates a new HTTP request. Unlike MCP, it does not require maintaining any **persistent connection or session state**.

    Therefore, agents do not need a **connection-holding manager like `McpManager`**."""

    @abstractmethod
    async def invoke(self, message: str, *, endpoint_url: str, headers: dict[str, str]) -> str:
        """Send a message and return the agent’s final text response.
        If the call fails, raise an AgentInvocationError with a user-safe error message."""

        