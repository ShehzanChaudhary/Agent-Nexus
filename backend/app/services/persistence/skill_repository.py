import uuid
from sqlalchemy.orm import load_only

from collections.abc import Sequence

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.skill import Skill, SkillCategory
from backend.app.services.persistence.base_repository import BaseRepository


class SkillRepository(BaseRepository[Skill]):
    def __init__(self) -> None:
        super().__init__(Skill)

    async def get_by_name(self, session: AsyncSession, name: str) -> Skill | None:
        result = await session.execute(select(Skill).where(Skill.name == name))
        return result.scalar_one_or_none()

    async def list_skills(
        self,
        session: AsyncSession,
        *,
        category: SkillCategory | None = None,
        enabled_only: bool = False,
        offset: int = 0,
        limit: int = 50,
    ) -> Sequence[Skill]:
        where = []
        if category is not None:
            where.append(Skill.category == category)
        if enabled_only:
            where.append(Skill.is_enabled.is_(True))
        return await self.get_many(session, where=where, offset=offset, limit=limit)

    async def list_enabled_for_prompt(self, session: AsyncSession) -> Sequence[Skill]:
        """For the **Hub’s system prompt**: include only **enabled skills** and only the **columns required for indexing**."""
        result = await session.execute(
            select(Skill)
            .where(Skill.is_enabled.is_(True))
            .order_by(Skill.name)
            .options(load_only(Skill.id, Skill.name, Skill.trigger_condition))
        )
        return result.scalars().all()

    async def increment_run_count(self, session: AsyncSession, skill_id: uuid.UUID) -> None:
        """**Atomic:** Avoid a read-modify-write operation to prevent **race conditions** (see File 5)."""
        await session.execute(
            update(Skill).where(Skill.id == skill_id).values(run_count=Skill.run_count + 1)
        )

skill_repository = SkillRepository()