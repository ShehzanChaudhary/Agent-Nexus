import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.exceptions import NotFoundError
from backend.app.schemas.chat import ConversationDetail, ConversationRead
from backend.app.services.persistence.conversation_repository import conversation_repository


class ConversationService:
    """The **chat history business logic** handles the sidebar chat list, retrieving a complete chat with all its messages, and deleting chats.

    The **route calls this service directly**; it never accesses the repository directly."""

    async def list(
        self,
        session: AsyncSession,
        *,
        agent_id: uuid.UUID | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> list[ConversationRead]:
        conversations = await conversation_repository.list_conversations(
            session, agent_id=agent_id, offset=offset, limit=limit
        )
        return [ConversationRead.model_validate(c) for c in conversations]

    async def get(self, session: AsyncSession, conversation_id: uuid.UUID) -> ConversationDetail:
        conversation = await conversation_repository.get_with_messages(session, conversation_id)
        if conversation is None:
            raise NotFoundError("Conversation not found")
        return ConversationDetail.model_validate(conversation)

    async def delete(self, session: AsyncSession, conversation_id: uuid.UUID) -> None:
        deleted = await conversation_repository.delete_by_id(session, conversation_id)
        if not deleted:
            raise NotFoundError("Conversation not found")
        await session.commit()

conversation_service = ConversationService()