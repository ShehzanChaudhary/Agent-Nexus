import uuid
from collections.abc import Sequence

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.tool_call_log import ToolCallLog, ToolSourceType, ToolCallStatus
from backend.app.services.persistence.base_repository import BaseRepository

RESULT_PREVIEW_CHARS = 4_000


class ToolCallLogRepository(BaseRepository[ToolCallLog]):
    def __init__(self) -> None:
        super().__init__(ToolCallLog)

    async def log(
        self,
        session: AsyncSession,
        *,
        conversation_id: uuid.UUID | None,
        tool_call_id: str | None,
        tool_name: str,
        source_type: ToolSourceType,
        source_id: uuid.UUID | None,
        source_name: str | None,
        arguments: dict | None,
        result: str | None,
        is_result_truncated: bool,
        status: ToolCallStatus,
        error_message: str | None,
        duration_ms: int | None,
    ) -> ToolCallLog:
        entry = ToolCallLog(
            conversation_id=conversation_id,
            tool_call_id=tool_call_id,
            tool_name=tool_name,
            source_type=source_type,
            source_id=source_id,
            source_name=source_name,
            arguments=arguments,
            result=result,
            is_result_truncated=is_result_truncated,
            status=status,
            error_message=error_message,
            duration_ms=duration_ms,
        )
        return await self.add(session, entry)

    async def list_for_conversation(
        self, session: AsyncSession, conversation_id: uuid.UUID
    ) -> Sequence[ToolCallLog]:
        """Returns **all tool calls for a conversation in chronological order**, for debugging and UI purposes."""
        return await self.get_many(
            session, where=[ToolCallLog.conversation_id == conversation_id], limit=200
        )

tool_call_log_repository = ToolCallLogRepository()