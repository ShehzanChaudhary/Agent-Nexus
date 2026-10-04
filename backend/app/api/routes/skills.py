import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import get_db
from backend.app.models.skill import SkillCategory
from backend.app.schemas.skill import SkillCreate, SkillDetail, SkillRead, SkillUpdate
from backend.app.services.skills.skill_service import skill_service

router = APIRouter(prefix="/skills", tags=["skills"])

@router.post("", response_model=SkillDetail, status_code=status.HTTP_201_CREATED)
async def create_skill(data: SkillCreate, db: AsyncSession = Depends(get_db)) -> SkillDetail:
    return await skill_service.create(db, data)

@router.get("", response_model=list[SkillRead])
async def list_skills(category: SkillCategory | None = None, enabled_only: bool = False, offset: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200), db: AsyncSession = Depends(get_db)) -> list[SkillRead]:
    return await skill_service.list(db, category=category, enabled_only=enabled_only, offset=offset, limit=limit)

@router.get("/{skill_id}", response_model=SkillDetail)
async def get_skill(skill_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> SkillDetail:
    return await skill_service.get(db, skill_id)

@router.patch("/{skill_id}", response_model=SkillDetail)
async def update_skill(skill_id: uuid.UUID, data: SkillUpdate, db: AsyncSession = Depends(get_db)) -> SkillDetail:
    return await skill_service.update(db, skill_id, data)

@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_skill(skill_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    await skill_service.delete(db, skill_id)