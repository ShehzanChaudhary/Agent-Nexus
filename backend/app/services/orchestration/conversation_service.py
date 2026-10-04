import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.exceptions import NotFoundError
from backend.app.schemas.chat import ConversationDetail, ConversationRead
from backend.app.services.persistence.conversation_repository import conversation_repository


class ConversationService:
    """The **chat history business logic**: the sidebar list, one full chat, and delete.

    Every method is scoped to one user. Someone else's chat answers exactly like a
    missing one (404), so ids cannot be probed.

    The **route calls this service directly**; it never accesses the repository directly."""

    async def list(
        self,
        session: AsyncSession,
        *,
        user_id: uuid.UUID,
        agent_id: uuid.UUID | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> list[ConversationRead]:
        conversations = await conversation_repository.list_conversations(
            session, user_id=user_id, agent_id=agent_id, offset=offset, limit=limit
        )
        return [ConversationRead.model_validate(c) for c in conversations]

    async def get(
        self, session: AsyncSession, conversation_id: uuid.UUID, *, user_id: uuid.UUID
    ) -> ConversationDetail:
        conversation = await conversation_repository.get_with_messages(session, conversation_id)
        if conversation is None or conversation.user_id != user_id:
            raise NotFoundError("Conversation not found")
        return ConversationDetail.model_validate(conversation)

    async def delete(
        self, session: AsyncSession, conversation_id: uuid.UUID, *, user_id: uuid.UUID
    ) -> None:
        conversation = await conversation_repository.get(session, conversation_id)
        if conversation is None or conversation.user_id != user_id:
            raise NotFoundError("Conversation not found")
        deleted = await conversation_repository.delete_by_id(session, conversation_id)
        if not deleted:
            raise NotFoundError("Conversation not found")
        await session.commit()

conversation_service = ConversationService()