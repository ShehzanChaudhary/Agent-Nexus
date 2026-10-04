from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import AsyncSessionLocal, get_db
from backend.app.core.exceptions import AuthenticationError
from backend.app.core.security import InvalidTokenError, token_service
from backend.app.models.user import User
from backend.app.services.persistence.user_repository import user_repository

_bearer_scheme = HTTPBearer(auto_error=False)


async def _authenticate(
    credentials: HTTPAuthorizationCredentials | None, db: AsyncSession
) -> User:
    """If the token is **missing, expired, tampered with**, or the **user no longer exists
    or is inactive**, all cases result in the same **401 `AuthenticationError`**."""
    if credentials is None:
        raise AuthenticationError("Not authenticated.")

    try:
        user_id: UUID = token_service.decode_access_token(credentials.credentials)
    except InvalidTokenError as exc:
        raise AuthenticationError("Invalid or expired token.") from exc

    user = await user_repository.get(db, user_id)
    if user is None or not user.is_active:
        raise AuthenticationError("Invalid or expired token.")

    return user


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Every protected route uses `Depends(get_current_user)`."""
    return await _authenticate(credentials, db)


async def get_current_user_id_for_stream(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> UUID:
    """Same checks, but with its own short session: a streaming route must not keep
    a request-scoped DB connection checked out for the whole length of the stream."""
    async with AsyncSessionLocal() as db:
        user = await _authenticate(credentials, db)
        return user.id