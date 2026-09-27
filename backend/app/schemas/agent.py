import uuid
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from backend.app.core.security import credential_cipher
from backend.app.models.agent import Agent, AgentProvider, AgentStatus
from backend.app.schemas.common import (
    Description,
    EndpointUrl,
    Headers,
    reject_null_fields,
)

AgentName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]

class AgentCreate(BaseModel):
    """POST /agents body."""

    model_config = ConfigDict(extra="forbid")

    name: AgentName
    description: Description | None = None
    provider: AgentProvider
    endpoint_url: EndpointUrl
    headers: Headers = Field(default_factory=dict)
    is_default: bool = False


class AgentUpdate(BaseModel):
    """PATCH /agents/{id} Body: Only the field that was sent will be changed.."""

    model_config = ConfigDict(extra="forbid")

    name: AgentName | None = None
    description: Description | None = None
    provider: AgentProvider | None = None
    endpoint_url: EndpointUrl | None = None
    headers: Headers | None = None
    is_default: bool | None = None

    @model_validator(mode="after")
    def _reject_nulls(self) -> "AgentUpdate":
        reject_null_fields(self, ("name", "provider", "endpoint_url", "headers", "is_default"))
        return self


class AgentRead(BaseModel):
    """Response: Never header values; only names and masked values.."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    provider: AgentProvider
    endpoint_url: str
    headers: dict[str, str] = Field(default_factory=dict)
    status: AgentStatus
    last_error: str | None
    is_default: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_agent(cls, agent: Agent, headers: dict[str, str]) -> "AgentRead":
        """The `headers` service provides the decrypted data; only masked data is sent here."""
        read = cls.model_validate(agent)
        read.headers = credential_cipher.mask(headers)
        return read