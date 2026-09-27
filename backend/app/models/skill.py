import enum

from sqlalchemy import Boolean, Enum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.core.database import Base
from backend.app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin
from backend.app.models.utils import enum_values

class SkillCategory(str, enum.Enum):
    GENERAL = "general"
    CODING = "coding"
    DATA = "data"
    COMMUNICATION = "communication"
    RESEARCH = "research"

class Skill(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "skills"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    category: Mapped[str] = mapped_column(
        Enum(SkillCategory, native_enum=False, length=32, values_callable=enum_values),
        default=SkillCategory.GENERAL,
    )

    """when to trigger: LLM will always see it"""
    trigger_condition: Mapped[str] = mapped_column(String(500))

    """skill.md entire markdown: loads when needed"""
    instructions: Mapped[str] = mapped_column(Text)

    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    run_count: Mapped[int] = mapped_column(Integer, default=0)

    def __repr__(self) -> str:
        return f"<Skill {self.name} ({self.category.value}) enabled={self.is_enabled}>"