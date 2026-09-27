import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import get_db
from backend.app.models.mcp_server import McpServerStatus, McpTransport
from backend.app.schemas.mcp_server import McpServerCreate, McpServerRead, McpServerUpdate
from backend.app.services.mcp.mcp_server_service import mcp_server_service

router = APIRouter(prefix="/tools", tags=["tools"])

@router.post("", response_model=McpServerRead, status_code=status.HTTP_201_CREATED)
async def register_server(
    data: McpServerCreate, db: AsyncSession = Depends(get_db)
) -> McpServerRead:
    return await mcp_server_service.create(db, data)

@router.get("", response_model=list[McpServerRead])
async def list_servers(
    transport: McpTransport | None = None,
    status: McpServerStatus | None = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> list[McpServerRead]:
    return await mcp_server_service.list(
        db, transport=transport, status=status, offset=offset, limit=limit
    )

@router.get("/{server_id}", response_model=McpServerRead)
async def get_server(server_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> McpServerRead:
    return await mcp_server_service.get(db, server_id)

@router.patch("/{server_id}", response_model=McpServerRead)
async def update_server(
    server_id: uuid.UUID, data: McpServerUpdate, db: AsyncSession = Depends(get_db)
) -> McpServerRead:
    return await mcp_server_service.update(db, server_id, data)

@router.post("/{server_id}/connect", response_model=McpServerRead)
async def connect_server(server_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> McpServerRead:
    return await mcp_server_service.connect(db, server_id)

@router.post("/{server_id}/disconnect", response_model=McpServerRead)
async def disconnect_server(server_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> McpServerRead:
    return await mcp_server_service.disconnect(db, server_id)

@router.delete("/{server_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_server(server_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    await mcp_server_service.delete(db, server_id)
