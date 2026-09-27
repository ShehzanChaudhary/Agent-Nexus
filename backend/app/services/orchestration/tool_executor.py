import uuid
import asyncio
import json
import time
from typing import Any
from dataclasses import dataclass

from backend.app.adapters.logger import logger
from backend.app.core.database import AsyncSessionLocal
from backend.app.models.tool_call_log import ToolCallStatus, ToolSourceType
from backend.app.services.orchestration.tool_registry import tool_registry
from backend.app.services.persistence.tool_call_log_repository import (
    RESULT_PREVIEW_CHARS,
    tool_call_log_repository,
)

TOOL_TIMEOUT_SECONDS = 30
MAX_ARGUMENTS_LOG_CHARS = 4_000 

@dataclass(slots=True, frozen=True)
class ToolExecutionResult:
    call_id: str
    tool_name: str
    status: ToolCallStatus
    duration_ms: int
    message: dict[str, Any]  # {"role": "tool", "tool_call_id": ..., "content": ...}

async def execute_tool_call(
    tool_call: dict[str, Any],
    *,
    conversation_id: uuid.UUID | None = None,
) -> dict[str, Any]:
    """Execute an **OpenAI-format tool call**. The result is always returned as a message with the **`tool` role**, even if the tool fails.

    The model should receive the failure reason so it can **understand what went wrong and adjust its next action**.

    Therefore, this function **never raises an exception**."""
    call_id = tool_call.get("id", "")
    function = tool_call.get("function", {})
    tool_name = function.get("name", "")
    raw_arguments = function.get("arguments") or "{}"

    started_at = time.monotonic()
    arguments: dict[str, Any] | None = None
    result_text: str | None = None
    status = ToolCallStatus.ERROR
    error_message: str | None = None

    try:
        try:
            arguments = json.loads(raw_arguments)
            if not isinstance(arguments, dict):
                raise ValueError("Arguments must be a JSON object.")
        except (json.JSONDecodeError, ValueError) as exc:
            raise ValueError(f"Invalid arguments JSON: {exc}") from exc

        tool = tool_registry.get(tool_name)
        if tool is None:
            raise ValueError(f"Unknown tool {tool_name!r}.")

        try:
            result_text = await asyncio.wait_for(
                tool.run(arguments), timeout=TOOL_TIMEOUT_SECONDS
            )
            status = ToolCallStatus.SUCCESS
        except TimeoutError:
            status = ToolCallStatus.TIMEOUT
            raise ValueError(
                f"Tool {tool_name!r} timed out after {TOOL_TIMEOUT_SECONDS}s."
            ) from None

    except Exception as exc:
        if status != ToolCallStatus.TIMEOUT:
            status = ToolCallStatus.ERROR
        error_message = str(exc)
        result_text = f"Error: {error_message}"
        if not isinstance(exc, ValueError):
            # This is an **internal tool error** (such as a network failure or unexpected crash), not a user-facing `ValueError`.

            # Log the **full traceback** for debugging, but return only a **generic error message to the model**.
            logger.exception("Tool %r failed unexpectedly", tool_name)
            result_text = f"Error: tool {tool_name!r} failed unexpectedly."

    duration_ms = int((time.monotonic() - started_at) * 1000)

    is_truncated = False
    logged_result = result_text
    if logged_result is not None and len(logged_result) > RESULT_PREVIEW_CHARS:
        logged_result = logged_result[:RESULT_PREVIEW_CHARS]
        is_truncated = True

    model_result = result_text
    if model_result is not None and len(model_result) > RESULT_PREVIEW_CHARS:
        model_result = model_result[:RESULT_PREVIEW_CHARS] + "\n...[truncated]"

    logged_arguments = arguments
    if logged_arguments is not None:
        serialized = json.dumps(logged_arguments)
        if len(serialized) > MAX_ARGUMENTS_LOG_CHARS:
            logged_arguments = {"_raw_truncated": serialized[:MAX_ARGUMENTS_LOG_CHARS]}

    tool = tool_registry.get(tool_name)
    try:
        async with AsyncSessionLocal() as db:
            await tool_call_log_repository.log(
                db,
                conversation_id=conversation_id,
                tool_call_id=call_id,
                tool_name=tool_name,
                source_type=tool.source_type if tool else ToolSourceType.BUILTIN,
                source_id=tool.source_id if tool else None,
                source_name=tool.source_name if tool else None,
                arguments=logged_arguments,
                result=logged_result,
                is_result_truncated=is_truncated,
                status=status,
                error_message=error_message,
                duration_ms=duration_ms,
            )
            await db.commit()
    except Exception:
        # A **logging failure must not prevent or block the tool result** from being returned..
        logger.exception("Failed to write tool_call_log for %r", tool_name)

    return ToolExecutionResult(
        call_id=call_id,
        tool_name=tool_name,
        status=status,
        duration_ms=duration_ms,
        message={
            "role": "tool",
            "tool_call_id": call_id,
            "content": model_result if model_result is not None else "Error: no result.",
        },
    )