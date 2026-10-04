import enum

from sqlalchemy import Boolean, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.core.database import Base
from backend.app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin
from backend.app.models.utils import enum_values

class AgentProvider(str, enum.Enum):
    AZURE_AI_FOUNDRY = "azure_ai_foundry"
    AWS_BEDROCK = "aws_bedrock"
    OPENAI = "openai"
    CUSTOM = "custom"

class AgentStatus(str, enum.Enum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    ERROR = "error"

class Agent(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "agents"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text)

    provider: Mapped[AgentProvider] = mapped_column(
        Enum(AgentProvider, native_enum=False, length=32, values_callable=enum_values)
    )
    endpoint_url: Mapped[str] = mapped_column(String(500))

    encrypted_headers: Mapped[str | None] = mapped_column(Text)

    status: Mapped[AgentStatus] = mapped_column(
        Enum(AgentStatus, native_enum=False, length=16, values_callable=enum_values),
        default=AgentStatus.DISCONNECTED
    )
    last_error: Mapped[str | None] = mapped_column(Text)

    is_default: Mapped[bool] = mapped_column(Boolean, default=False)

    def __repr__(self) -> str:
        return f"<Agent {self.name} ({self.provider.value}) {self.status.value}>"