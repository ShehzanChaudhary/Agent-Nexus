import asyncio
import json
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from backend.app.adapters.logger import logger
from backend.app.adapters.openrouter import TextDelta, ToolCallsRequested, openrouter_client
from backend.app.core.database import AsyncSessionLocal
from backend.app.models.conversation import Conversation, Message, MessageRole
from backend.app.schemas.chat import (
    ChatRequest,
    ConversationEvent,
    DoneEvent,
    ErrorCode,
    ErrorEvent,
    StreamEvent,
    ToolCallFinishedEvent,
    ToolCallStartedEvent,
    TokenEvent,
)
from backend.app.services.orchestration.prompt_builder import prompt_builder
from backend.app.services.orchestration.tool_executor import execute_tool_call
from backend.app.services.orchestration.tool_registry import tool_registry
from backend.app.services.persistence.agent_repository import agent_repository
from backend.app.services.persistence.conversation_repository import (
    conversation_repository,
    message_repository,
)

TITLE_MAX_LEN = 60
MAX_TOOL_ROUNDS = 8 


@dataclass(slots=True)
class ChatTurn:
    conversation_id: UUID
    messages: list[dict[str, Any]]


class ChatService:
    """One chat turn follows this flow:

    **Save the user message → run the agent loop** (stream the LLM response, execute tools when needed, then send the tool results back to the LLM) → **continue the loop until the LLM returns only text**."""

    async def start_turn(self, request: ChatRequest) -> ChatTurn:
        async with AsyncSessionLocal() as db:
            if request.conversation_id is None:
                if request.agent_id is not None:
                    await agent_repository.get_or_raise(db, request.agent_id)
                conversation = await conversation_repository.add(
                    db,
                    Conversation(
                        title=request.message[:TITLE_MAX_LEN],
                        agent_id=request.agent_id,
                    ),
                )
            else:
                conversation = await conversation_repository.get_or_raise(
                    db, request.conversation_id
                )

            conversation_id = conversation.id
            await message_repository.add_message(
                db, conversation_id, MessageRole.USER, content=request.message
            )
            history = await message_repository.list_for_llm(db, conversation_id)
            messages = await prompt_builder.build_messages(db, history)
            await db.commit()

        return ChatTurn(conversation_id=conversation_id, messages=messages)

    async def stream_turn(self, turn: ChatTurn) -> AsyncIterator[StreamEvent]:
        yield ConversationEvent(conversation_id=turn.conversation_id)

        messages = list(turn.messages)
        error: tuple[ErrorCode, str] | None = None
        last_message_id: UUID | None = None

        for round_num in range(MAX_TOOL_ROUNDS):
            parts: list[str] = []
            tool_calls: list[dict[str, Any]] | None = None

            try:
                async for item in openrouter_client.stream_chat(
                    messages, tools=tool_registry.definitions()
                ):
                    if isinstance(item, TextDelta):
                        parts.append(item.text)
                        yield TokenEvent(text=item.text)
                    elif isinstance(item, ToolCallsRequested):
                        tool_calls = item.tool_calls
            except Exception:
                logger.exception(
                    "LLM stream failed for conversation %s (round %s)",
                    turn.conversation_id,
                    round_num,
                )
                error = ("llm_error", "The model failed to respond. Please try again.")
            finally:
                text = "".join(parts)
                saved_message: Message | None = None
                if text or tool_calls:
                    try:
                        saved_message = await asyncio.shield(
                            self._save_assistant_message(
                                turn.conversation_id, text or None, tool_calls
                            )
                        )
                    except Exception:
                        logger.exception(
                            "Failed to save assistant message for conversation %s",
                            turn.conversation_id,
                        )
                        if error is None:
                            error = ("internal_error", "Could not save the reply. Please try again.")

            if error is not None:
                yield ErrorEvent(code=error[0], message=error[1])
                return

            if saved_message is not None:
                last_message_id = saved_message.id

            if not tool_calls:
                break  # model return text direct

            # Add the assistant’s **tool-call message** to the LLM history.

             #The message format is taken directly from the **`Message` stored in the database**, so the format remains consistent in both places.
            messages.append(saved_message.to_llm_message())

            for call in tool_calls:
                function = call.get("function", {})
                yield ToolCallStartedEvent(
                    call_id=call.get("id", ""),
                    tool_name=function.get("name", ""),
                    arguments=self._safe_parse_arguments(function.get("arguments")),
                )

            results = await asyncio.gather(
                *(
                    execute_tool_call(call, conversation_id=turn.conversation_id)
                    for call in tool_calls
                )
            )

            for result in results:
                yield ToolCallFinishedEvent(
                    call_id=result.call_id,
                    tool_name=result.tool_name,
                    status=result.status,
                    duration_ms=result.duration_ms,
                )
                messages.append(result.message)
        else:
            yield ErrorEvent(
                code="agent_error",
                message="The assistant took too many steps to respond. Please try again.",
            )
            return

        if last_message_id is None:
            yield ErrorEvent(code="llm_error", message="The model returned an empty response.")
            return

        yield DoneEvent(conversation_id=turn.conversation_id, message_id=last_message_id)

    async def _save_assistant_message(
        self,
        conversation_id: UUID,
        content: str | None,
        tool_calls: list[dict[str, Any]] | None,
    ) -> Message:
        async with AsyncSessionLocal() as db:
            message = await message_repository.add_message(
                db,
                conversation_id,
                MessageRole.ASSISTANT,
                content=content,
                tool_calls=tool_calls,
            )
            await db.commit()
            return message

    @staticmethod
    def _safe_parse_arguments(raw: str | None) -> dict[str, Any]:
        if not raw:
            return {}
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else {"value": parsed}
        except json.JSONDecodeError:
            return {"_raw": raw}


chat_service = ChatService()