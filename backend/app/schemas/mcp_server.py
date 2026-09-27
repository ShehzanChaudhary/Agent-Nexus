import re
import shlex
import uuid
from datetime import datetime
from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from backend.app.core.security import credential_cipher
from backend.app.models.mcp_server import McpServer, McpServerStatus, McpTransport
from backend.app.schemas.common import (
    Description,
    EndpointUrl,
    reject_null_fields,
    validate_headers,
)

MAX_SECRETS = 20
MAX_COMMAND_LENGTH = 1000

# Only allow these executables to run
ALLOWED_STDIO_EXECUTABLES = {"npx", "uvx", "node", "python", "python3", "docker"}
_SHELL_OPERATORS = {";", "&", "&&", "|", "||", ">", ">>", "<"}

_ENV_NAME_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
# These hijack the loading/behavior of the process: they can execute code
# even with allowed commands.
BLOCKED_ENV_VARS = {
    "PATH",
    "LD_PRELOAD",
    "LD_LIBRARY_PATH",
    "DYLD_INSERT_LIBRARIES",
    "DYLD_LIBRARY_PATH",
    "NODE_OPTIONS",
    "PYTHONPATH",
    "PYTHONSTARTUP",
    "PYTHONHOME",
}


def validate_stdio_command(value: str) -> str:
    if any(ch in value for ch in "\r\n\x00"):
        raise ValueError("command must be a single line")
    try:
        parts = shlex.split(value)
    except ValueError:
        raise ValueError("command has unbalanced quotes") from None
    if not parts:
        raise ValueError("command cannot be empty")

    executable = parts[0]
    if "/" in executable or "\\" in executable:
        raise ValueError("executable must be a bare command name, not a path")

    name = executable.lower()
    for suffix in (".cmd", ".exe"):  # Windows: npx.cmd, node.exe
        if name.endswith(suffix):
            name = name[: -len(suffix)]
    if name not in ALLOWED_STDIO_EXECUTABLES:
        allowed = ", ".join(sorted(ALLOWED_STDIO_EXECUTABLES))
        raise ValueError(f"executable must be one of: {allowed}")

    if any(part in _SHELL_OPERATORS for part in parts[1:]):
        raise ValueError("shell operators are not supported; the command runs without a shell")
    return value


def validate_env_vars(value: dict[str, str]) -> dict[str, str]:
    if len(value) > MAX_SECRETS:
        raise ValueError(f"at most {MAX_SECRETS} environment variables are allowed")
    for name, env_value in value.items():
        if not _ENV_NAME_RE.fullmatch(name):
            raise ValueError(f"invalid environment variable name: {name!r}")
        if name.upper() in BLOCKED_ENV_VARS:
            raise ValueError(f"environment variable {name!r} is not allowed")
        if "\x00" in env_value:
            raise ValueError(f"value of {name!r} must not contain null bytes")
    return value


ServerName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]
StdioCommand = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=MAX_COMMAND_LENGTH
    ),
    AfterValidator(validate_stdio_command),
]


class McpServerCreate(BaseModel):
    """POST /tools body (UI Register MCP Server form)."""

    model_config = ConfigDict(extra="forbid")

    name: ServerName
    description: Description | None = None
    transport: McpTransport
    command: StdioCommand | None = None   # Only for stdio
    url: EndpointUrl | None = None        # Only for sse/http
    # stdio: environment variables | sse/http: HTTP headers
    secrets: dict[str, str] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _check_transport_fields(self) -> "McpServerCreate":
        if self.transport is McpTransport.STDIO:
            if not self.command:
                raise ValueError("command is required for stdio transport")
            if self.url is not None:
                raise ValueError("url is not allowed for stdio transport")
            validate_env_vars(self.secrets)
        else:
            if not self.url:
                raise ValueError("url is required for sse/http transport")
            if self.command is not None:
                raise ValueError("command is not allowed for sse/http transport")
            validate_headers(self.secrets)
        return self


class McpServerUpdate(BaseModel):
    """PATCH /tools/{id}. 'Transport' isn't even applicable here: it doesn't change after registration."""

    model_config = ConfigDict(extra="forbid")

    name: ServerName | None = None
    description: Description | None = None
    command: StdioCommand | None = None
    url: EndpointUrl | None = None
    secrets: dict[str, str] | None = None

    @model_validator(mode="after")
    def _reject_nulls(self) -> "McpServerUpdate":
        reject_null_fields(self, ("name", "command", "url", "secrets"))
        return self


class McpToolRead(BaseModel):
    name: str
    description: str | None = None


class McpServerRead(BaseModel):
    """Response: only secret's key, values masked."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    transport: McpTransport
    command: str | None
    url: str | None
    secrets: dict[str, str] = Field(default_factory=dict)
    status: McpServerStatus
    last_error: str | None
    tools: list[McpToolRead] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_server(cls, server: McpServer, secrets: dict[str, str]) -> "McpServerRead":
        """Only masked"""
        read = cls.model_validate(server)
        read.secrets = credential_cipher.mask(secrets)
        read.tools = [McpToolRead.model_validate(t) for t in (server.tools_cache or [])]
        return read