import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.skill import SkillCategory
from backend.app.schemas.skill import SkillCreate, SkillDetail, SkillRead, SkillUpdate
from backend.app.services.persistence.skill_repository import skill_repository
from backend.app.models.skill import Skill, SkillCategory


class SkillService:
    async def create(self, session: AsyncSession, data: SkillCreate) -> SkillDetail:
        skill = await skill_repository.add(session, Skill(**data.model_dump()))
        await session.commit()
        return SkillDetail.model_validate(skill)

    async def get(self, session: AsyncSession, skill_id: uuid.UUID) -> SkillDetail:
        skill = await skill_repository.get_or_raise(session, skill_id)
        return SkillDetail.model_validate(skill)

    async def list(
        self,
        session: AsyncSession,
        *,
        category: SkillCategory | None = None,
        enabled_only: bool = False,
        offset: int = 0,
        limit: int = 50,
    ) -> list[SkillRead]:
        skills = await skill_repository.list_skills(
            session, category=category, enabled_only=enabled_only, offset=offset, limit=limit
        )
        return [SkillRead.model_validate(s) for s in skills]

    async def update(
        self, session: AsyncSession, skill_id: uuid.UUID, data: SkillUpdate
    ) -> SkillDetail:
        skill = await skill_repository.get_or_raise(session, skill_id)
        values = data.model_dump(exclude_unset=True)
        if values:
            skill = await skill_repository.update(session, skill, values)
        await session.commit()
        return SkillDetail.model_validate(skill)

    async def delete(self, session: AsyncSession, skill_id: uuid.UUID) -> None:
        await skill_repository.get_or_raise(session, skill_id)
        await skill_repository.delete_by_id(session, skill_id)
        await session.commit()

skill_service = SkillService()