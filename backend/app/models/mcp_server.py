import enum

from sqlalchemy import JSON, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.core.database import Base
from backend.app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin
from backend.app.models.utils import enum_values

class McpTransport(str, enum.Enum):
    STDIO = "stdio"
    SSE = "sse"
    HTTP = "http"

class McpServerStatus(str, enum.Enum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    ERROR = "error"

class McpServer(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "mcp_server"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text)

    transport: Mapped[McpTransport] = mapped_column(
        Enum(McpTransport, native_enum=False, length=16, values_callable=enum_values)
    )

    """for stdio: commad, for sse/http: None"""
    command: Mapped[str | None] = mapped_column(String(1000))

    """for sse/http: server's url, for stdio: None"""
    url: Mapped[str | None] = mapped_column(String(500))

    encrypted_secrets: Mapped[str | None] = mapped_column(Text)

    status: Mapped[McpServerStatus] = mapped_column(
        Enum(McpServerStatus, native_enum=False, length=16, values_callable=enum_values),
        default=McpServerStatus.DISCONNECTED,
    )
    last_error: Mapped[str | None] = mapped_column(Text)

    """last snapshot of the tools"""
    tools_cache: Mapped[list | None] = mapped_column(JSON)

    def __repr__(self) -> str:
        return f"<McpServer {self.name} ({self.transport.value}) {self.status.value}>"