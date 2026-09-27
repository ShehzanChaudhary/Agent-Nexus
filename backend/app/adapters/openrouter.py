import uuid
from collections.abc import AsyncGenerator
from dataclasses import dataclass
from typing import Any

from openai import AsyncOpenAI
from openai.types.chat import ChatCompletionMessageParam

from backend.app.adapters.logger import logger
from backend.app.core.config import get_settings

settings = get_settings()


@dataclass(slots=True, frozen=True)
class TextDelta:
    """A chunk of model's response"""

    text: str


@dataclass(slots=True, frozen=True)
class ToolCallsRequested:
    """The model requested tool execution. This is returned **once at the end of the stream**, containing all accumulated tool calls.

    Each call follows the **OpenAI format**:

    ```json
    {
    "id": "...",
    "type": "function",
    "function": {
        "name": "...",
        "arguments": "..."
    }
    }
    ```

    The `arguments` field is a **JSON string**, not a JSON object.

    The exact same format is stored in the database under `Message.tool_calls` and is also sent back to the model.
    """

    tool_calls: list[dict[str, Any]]


LLMStreamItem = TextDelta | ToolCallsRequested


class OpenRouterClient:
    """A wrapper for communicating with **OpenRouter using its OpenAI-compatible API**.

    It provides a **single, unified interface for all LLM interactions across the entire project**.."""

    def __init__(self) -> None:
        self._client = AsyncOpenAI(
            api_key=settings.openrouter_api_key,
            base_url=settings.openrouter_base_url,
        )
        self._model = settings.openrouter_model

    async def stream_chat(
        self,
        messages: list[ChatCompletionMessageParam],
        tools: list[dict[str, Any]] | None = None,
    ) -> AsyncGenerator[LLMStreamItem, None]:
        """Text is returned in **chunks (`TextDelta`)**, and if the model requests a tool, a single **`ToolCallsRequested`** event is emitted at the end."""
        kwargs: dict[str, Any] = {}
        if tools:
            kwargs["tools"] = tools

        pending: dict[int, dict[str, Any]] = {}  # index -> adha bana tool call

        try:
            stream = await self._client.chat.completions.create(
                model=self._model,
                messages=messages,
                stream=True,
                **kwargs,
            )
            async for chunk in stream:
                if not chunk.choices:
                    continue
                delta = chunk.choices[0].delta
                if delta.content:
                    yield TextDelta(text=delta.content)
                for tool_call_delta in delta.tool_calls or []:
                    self._merge_tool_call_delta(pending, tool_call_delta)
        except Exception:
            logger.exception("OpenRouter call failed (model=%s)", self._model)
            raise

        if pending:
            yield ToolCallsRequested(tool_calls=self._finalize_tool_calls(pending))

    async def stream_reply(
        self, messages: list[ChatCompletionMessageParam]
    ) -> AsyncGenerator[str, None]:
        """If you only need **text without tool calls**, use the **existing simple interface**."""
        async for item in self.stream_chat(messages):
            if isinstance(item, TextDelta):
                yield item.text

    # --------------------------------------------------------- internal

    @staticmethod
    def _merge_tool_call_delta(pending: dict[int, dict[str, Any]], delta: Any) -> None:
        entry = pending.setdefault(
            delta.index,
            {"id": "", "type": "function", "function": {"name": "", "arguments": ""}},
        )
        if delta.id and not entry["id"]:
            entry["id"] = delta.id
        if delta.function:
            if delta.function.name and not entry["function"]["name"]:
                entry["function"]["name"] = delta.function.name
            if delta.function.arguments:
                entry["function"]["arguments"] += delta.function.arguments

    @staticmethod
    def _finalize_tool_calls(pending: dict[int, dict[str, Any]]) -> list[dict[str, Any]]:
        tool_calls = []
        for index in sorted(pending):
            call = pending[index]
            if not call["id"]:
                call["id"] = f"call_{uuid.uuid4().hex[:24]}"
            if not call["function"]["arguments"]:
                call["function"]["arguments"] = "{}"  # bina arguments wale tool ke liye
            tool_calls.append(call)
        return tool_calls

openrouter_client = OpenRouterClient()