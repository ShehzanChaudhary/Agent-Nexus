import uuid
from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from backend.app.models.conversation import Conversation, Message, MessageRole
from backend.app.services.persistence.base_repository import BaseRepository, MAX_PAGE_SIZE


class ConversationRepository(BaseRepository[Conversation]):
    def __init__(self) -> None:
        super().__init__(Conversation)

    async def get_with_messages(
        self, session: AsyncSession, conversation_id: uuid.UUID
    ) -> Conversation | None:
        """This must be used **before accessing `Conversation.messages`** because the relationship is configured with **`lazy="raise"`** (see File 7)."""
        return await self.get(
            session, conversation_id, options=[selectinload(Conversation.messages)]
        )

    async def list_conversations(
        self,
        session: AsyncSession,
        *,
        user_id: uuid.UUID,
        agent_id: uuid.UUID | None = None,
        offset: int = 0,
        limit: int = 50,
    ) -> Sequence[Conversation]:
        """For the **sidebar**: the user's own chats, newest first, without their messages."""
        statement = select(Conversation).where(Conversation.user_id == user_id)
        if agent_id is not None:
            statement = statement.where(Conversation.agent_id == agent_id)
        statement = (
            statement.order_by(Conversation.created_at.desc(), Conversation.id.desc())
            .offset(max(offset, 0))
            .limit(min(max(limit, 1), MAX_PAGE_SIZE))
        )
        result = await session.execute(statement)
        return result.scalars().all()


class MessageRepository(BaseRepository[Message]):
    def __init__(self) -> None:
        super().__init__(Message)

    async def get_next_position(
        self, session: AsyncSession, conversation_id: uuid.UUID
    ) -> int:
        """The **next available position number**. The new message will be created using this position."""
        result = await session.execute(
            select(func.max(Message.position)).where(
                Message.conversation_id == conversation_id
            )
        )
        current_max = result.scalar_one_or_none()
        return 0 if current_max is None else current_max + 1

    async def add_message(
        self,
        session: AsyncSession,
        conversation_id: uuid.UUID,
        role: MessageRole,
        *,
        content: str | None = None,
        tool_calls: list[dict] | None = None,
        tool_call_id: str | None = None,
        tool_name: str | None = None,
    ) -> Message:
        """Automatically determines the **`position`**, so the caller does not need to track it manually."""
        position = await self.get_next_position(session, conversation_id)
        message = Message(
            conversation_id=conversation_id,
            position=position,
            role=role,
            content=content,
            tool_calls=tool_calls,
            tool_call_id=tool_call_id,
            tool_name=tool_name,
        )
        return await self.add(session, message)

    async def list_for_llm(
        self, session: AsyncSession, conversation_id: uuid.UUID
    ) -> Sequence[Message]:
        """Returns the **complete conversation history in position order**, formatted and ready to be sent to the **LLM**."""
        result = await session.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.position)
        )
        return result.scalars().all()

conversation_repository = ConversationRepository()
message_repository = MessageRepository()