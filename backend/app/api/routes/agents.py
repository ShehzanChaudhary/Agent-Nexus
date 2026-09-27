import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import get_db
from backend.app.models.agent import AgentProvider, AgentStatus
from backend.app.schemas.agent import AgentCreate, AgentRead, AgentUpdate
from backend.app.services.agents.agent_service import agent_service

router = APIRouter(prefix="/agents", tags=["agents"])

@router.post("/{agent_id}/connect", response_model=AgentRead)
async def connect_agent(agent_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> AgentRead:
    return await agent_service.connect(db, agent_id)

@router.post("/{agent_id}/disconnect", response_model=AgentRead)
async def disconnect_agent(agent_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> AgentRead:
    return await agent_service.disconnect(db, agent_id)

@router.post("", response_model=AgentRead, status_code=status.HTTP_201_CREATED)
async def create_agent(data: AgentCreate, db: AsyncSession = Depends(get_db)) -> AgentRead:
    return await agent_service.create(db, data)

@router.get("", response_model=list[AgentRead])
async def list_agents(provider: AgentProvider | None = None, status: AgentStatus | None = None, offset: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200), db: AsyncSession = Depends(get_db)) -> list[AgentRead]:
    return await agent_service.list(db, provider=provider, status=status, offset=offset, limit=limit)

@router.get("/{agent_id}", response_model=AgentRead)
async def get_agent(agent_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> AgentRead:
    return await agent_service.get(db, agent_id)

@router.patch("/{agent_id}", response_model=AgentRead)
async def update_agent(agent_id: uuid.UUID, data: AgentUpdate, db: AsyncSession = Depends(get_db)) -> AgentRead:
    return await agent_service.update(db, agent_id, data)

@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(agent_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    return await agent_service.delete(db, agent_id)