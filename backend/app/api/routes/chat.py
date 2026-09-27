from collections.abc import AsyncIterator

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from backend.app.schemas.chat import ChatRequest
from backend.app.services.orchestration.chat_service import chat_service

router = APIRouter(prefix="/chat", tags=["chat"])

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",  
}

@router.post("")
async def chat(body: ChatRequest) -> StreamingResponse:
    turn = await chat_service.start_turn(body)

    async def event_stream() -> AsyncIterator[str]:
        async for event in chat_service.stream_turn(turn):
            yield event.to_sse()

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )