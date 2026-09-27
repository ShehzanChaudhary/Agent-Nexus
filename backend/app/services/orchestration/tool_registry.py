import re
import uuid
from abc import ABC, abstractmethod
from typing import Any

from backend.app.models.tool_call_log import ToolSourceType

# OpenAI/OpenRouter function names: letters, digits, _ aur -, max 64 chars
TOOL_NAME_PATTERN = re.compile(r"^[a-zA-Z0-9_-]{1,64}$")

_REQUIRED_ATTRIBUTES = ("name", "description", "parameters", "source_type")

class Tool(ABC):
    """A **tool exposed to the model**. Built-in tools, MCP tools, agent-as-tools, and skills will all implement this same interface.

    ### Subclasses must define these attributes:

    - **`name`** — The name the model uses to call the tool.
    - **`description`** — Tells the model what the tool does and when it should be used.
    - **`parameters`** — The JSON Schema defining the tool’s arguments, for example:
    ```json
    {
        "type": "object",
        "properties": {}
    }
    ```
    - **`source_type`** — Used by `ToolCallLog` to identify the tool source: `builtin`, `mcp`, `agent`, or `skill`.
    - **Optional `source_id`, `source_name`** — Identifies which MCP server, agent, or other source provides the tool."""

    name: str
    description: str
    parameters: dict[str, Any]
    source_type: ToolSourceType
    source_id: uuid.UUID | None = None
    source_name: str | None = None

    @abstractmethod
    async def run(self, arguments: dict[str, Any]) -> str:
        """Execute the tool and return the result as a **string**. The tool message sent back to the model must always have its **content as a string**."""

    def to_openai(self) -> dict[str, Any]:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.parameters,
            },
        }

class ToolRegistry:
    """A simple **directory for looking up tools by name**.

    It only handles **tool lookup**. Tool execution, timeouts, and logging are handled by the **executor**."""

    def __init__(self) -> None:
        self._tools: dict[str, Tool] = {}

    def register(self, tool: Tool) -> None:
        missing = [attr for attr in _REQUIRED_ATTRIBUTES if not hasattr(tool, attr)]
        if missing:
            raise ValueError(f"{type(tool).__name__} is missing: {', '.join(missing)}")
        if not TOOL_NAME_PATTERN.match(tool.name):
            raise ValueError(
                f"Invalid tool name {tool.name!r}: only letters, digits, '_' and '-' (max 64 chars)"
            )
        if tool.name in self._tools:
            raise ValueError(f"Tool {tool.name!r} is already registered")
        self._tools[tool.name] = tool

    def unregister(self, name: str) -> None:
        self._tools.pop(name, None)

    def unregister_source(self, source_id: uuid.UUID) -> int:
        """Remove **all tools belonging to an MCP server or agent at once** and return the **number of tools removed**."""
        names = [name for name, tool in self._tools.items() if tool.source_id == source_id]
        for name in names:
            del self._tools[name]
        return len(names)

    def get(self, name: str) -> Tool | None:
        return self._tools.get(name)

    def definitions(self) -> list[dict[str, Any]]:
        """For the **`tools=` parameter**: the list of tools that will be **sent to the model**."""
        return [tool.to_openai() for tool in self._tools.values()]

    def __len__(self) -> int:
        return len(self._tools)

tool_registry = ToolRegistry()