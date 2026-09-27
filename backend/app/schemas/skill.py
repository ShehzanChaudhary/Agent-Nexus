import uuid
from datetime import datetime
from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    StringConstraints,
    model_validator,
)

from backend.app.models.skill import SkillCategory
from backend.app.schemas.common import reject_null_fields

# MySQL TEXT = 65,535 *bytes*. utf8mb4 a
# character take up to 4 bytes
MAX_INSTRUCTIONS_CHARS = 15_000


def _normalize_spaces(value: str) -> str:
    return " ".join(value.split())


def _single_line(value: str) -> str:
    if "\n" in value or "\r" in value:
        raise ValueError("must be a single line")
    return value


SkillName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
    AfterValidator(_normalize_spaces),
]
TriggerCondition = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=500),
    AfterValidator(_single_line),
]
Instructions = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=MAX_INSTRUCTIONS_CHARS
    ),
]


class SkillCreate(BaseModel):
    """POST /skills body (UI Add Skill form)."""

    model_config = ConfigDict(extra="forbid")

    name: SkillName
    category: SkillCategory = SkillCategory.GENERAL
    trigger_condition: TriggerCondition
    instructions: Instructions
    is_enabled: bool = True


class SkillUpdate(BaseModel):
    """PATCH /skills/{id}: The UI toggle simply sends {"is_enabled": false}."""

    model_config = ConfigDict(extra="forbid")

    name: SkillName | None = None
    category: SkillCategory | None = None
    trigger_condition: TriggerCondition | None = None
    instructions: Instructions | None = None
    is_enabled: bool | None = None

    @model_validator(mode="after")
    def _reject_nulls(self) -> "SkillUpdate":
        reject_null_fields(
            self,
            ("name", "category", "trigger_condition", "instructions", "is_enabled"),
        )
        return self


class SkillRead(BaseModel):
    """List response: Without instructions(lightweight payload)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    category: SkillCategory
    trigger_condition: str
    is_enabled: bool
    run_count: int
    created_at: datetime
    updated_at: datetime


class SkillDetail(SkillRead):
    """Single Skill (Edit/View): With instructions."""

    instructions: str