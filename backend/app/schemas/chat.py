import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from backend.app.models.conversation import MessageRole
from backend.app.models.tool_call_log import ToolCallStatus

MAX_MESSAGE_CHARS = 10_000
# Lines starting with ':' are treated as comments: the client ignores them, but
# the connection stays alive (proxies drop idle connections)
SSE_KEEPALIVE = ": keep-alive\n\n"

ChatText = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_MESSAGE_CHARS)
]

"""--------Request----------"""
class ChatRequest(BaseModel):
    """POST /Chat body"""
    model_config = ConfigDict(extra="forbid")

    message: ChatText
    conversation_id: uuid.UUID | None = None #None = New chat
    agent_id: uuid.UUID | None = None #None = Hub orchestrator

    @model_validator(mode="after")
    def _agent_only_for_new_chat(self) -> "ChatRequest":
        if self.conversation_id is not None and self.agent_id is not None:
            raise ValueError("agent_id can only be set when starting a new conversation")
        return self

"""--------Stream Events--------"""
class StreamEvent(BaseModel):
    type: str

    def to_sse(self) -> str:
        """`model_dump_json` returns a single-line JSON string (newlines are escaped)."""
        return f"event: {self.type}\ndata: {self.model_dump_json()}\n\n"

class ConversationEvent(StreamEvent):
    type: Literal["conversation"] = "conversation"
    conversation_id: uuid.UUID

class TokenEvent(StreamEvent):
    type: Literal["token"] = "token"
    text: str

class ToolCallStartedEvent(StreamEvent):
    type: Literal["tool_call_started"] = "tool_call_started"
    call_id: str
    tool_name: str
    arguments: dict[str, Any] = Field(default_factory=dict)


class ToolCallFinishedEvent(StreamEvent):
    type: Literal["tool_call_finished"] = "tool_call_finished"
    call_id: str
    tool_name: str
    status: ToolCallStatus
    duration_ms: int


class DoneEvent(StreamEvent):
    type: Literal["done"] = "done"
    conversation_id: uuid.UUID
    message_id: uuid.UUID


ErrorCode = Literal[
    "llm_error", "tool_error", "agent_error", "rate_limited", "internal_error"
]

class ErrorEvent(StreamEvent):
    type: Literal["error"] = "error"
    code: ErrorCode
    message: str   # user-safe text


AnyStreamEvent = Annotated[
    ConversationEvent
    | TokenEvent
    | ToolCallStartedEvent
    | ToolCallFinishedEvent
    | DoneEvent
    | ErrorEvent,
    Field(discriminator="type"),
]

"""--------History Responses------"""
class ToolCallRead(BaseModel):
    id: str
    name: str
    arguments: str 

    @model_validator(mode="before")
    @classmethod
    def _flatten_openai_format(cls, data: Any) -> Any:
        """OpenAI format stored in DB: {"id", "type", "function": {"name", "arguments"}}."""
        if isinstance(data, dict) and "function" in data:
            function = data["function"] or {}
            return {
                "id": data.get("id"),
                "name": function.get("name"),
                "arguments": function.get("arguments", ""),
            }
        return data


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    position: int
    role: MessageRole
    content: str | None
    tool_calls: list[ToolCallRead] | None
    tool_call_id: str | None
    tool_name: str | None
    created_at: datetime


class ConversationRead(BaseModel):
    """for Sidebar/list: without messages."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str | None
    agent_id: uuid.UUID | None
    created_at: datetime
    updated_at: datetime


class ConversationDetail(ConversationRead):
    """Upon opening a chat: All messages in the order of their position."""

    messages: list[MessageRead]