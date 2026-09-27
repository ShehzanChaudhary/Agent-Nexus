import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    Uuid,
)
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.core.database import Base
from backend.app.models.mixins import UUIDPrimaryKeyMixin, utcnow
from backend.app.models.utils import enum_values

class ToolSourceType(str, enum.Enum):
    MCP = "mcp"          # MCP server tool
    AGENT = "agent"      # remote agent (agent-as-tool)
    SKILL = "skill"      # load_skill(...) call
    BUILTIN = "builtin"  # Built In

class ToolCallStatus(str, enum.Enum):
    SUCCESS = "success"
    ERROR = "error"
    TIMEOUT = "timeout"

class ToolCallLog(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "tool_call_logs"

    conversation_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("conversations.id", ondelete="SET NULL"), index=True
    )
    
    tool_call_id: Mapped[str | None] = mapped_column(String(100))

    tool_name: Mapped[str] = mapped_column(String(200), index=True)

    source_type: Mapped[ToolSourceType] = mapped_column(
        Enum(ToolSourceType, native_enum=False, length=16, values_callable=enum_values)
    )
    source_id: Mapped[uuid.UUID | None] = mapped_column(Uuid)
    source_name: Mapped[str | None] = mapped_column(String(100))

    arguments: Mapped[dict | None] = mapped_column(JSON)
    result: Mapped[str | None] = mapped_column(Text().with_variant(LONGTEXT(), "mysql"))
    is_result_truncated: Mapped[bool] = mapped_column(Boolean, default=False)

    status: Mapped[ToolCallStatus] = mapped_column(
        Enum(ToolCallStatus, native_enum=False, length=16, values_callable=enum_values)
    )
    error_message: Mapped[str | None] = mapped_column(Text)
    duration_ms: Mapped[int | None] = mapped_column(Integer)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)

    def __repr__(self) -> str:
        return f"<ToolCallLog {self.tool_name} {self.status.value} {self.duration_ms}ms>"