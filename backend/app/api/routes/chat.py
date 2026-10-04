from collections.abc import AsyncIterator
from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from backend.app.core.deps import get_current_user_id_for_stream
from backend.app.schemas.chat import ChatRequest
from backend.app.services.orchestration.chat_service import chat_service

router = APIRouter(prefix="/chat", tags=["chat"])

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",
}

@router.post("")
async def chat(
    body: ChatRequest,
    user_id: UUID = Depends(get_current_user_id_for_stream),
) -> StreamingResponse:
    turn = await chat_service.start_turn(body, user_id)

    async def event_stream() -> AsyncIterator[str]:
        async for event in chat_service.stream_turn(turn):
            yield event.to_sse()

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )