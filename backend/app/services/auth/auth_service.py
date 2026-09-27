from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.exceptions import AuthenticationError, ConflictError
from backend.app.core.security import password_hasher, token_service
from backend.app.models.user import User
from backend.app.schemas.user import TokenResponse, UserCreate, UserLogin, UserRead
from backend.app.services.persistence.user_repository import user_repository

class AuthService:
    async def signup(self, session: AsyncSession, data: UserCreate) -> TokenResponse:
        existing = await user_repository.get_by_email(session, data.email)
        if existing is not None:
            raise ConflictError("An account with this email already exists.")

        user = User(email=data.email, hashed_password=password_hasher.hash(data.password))
        user = await user_repository.add(session, user)
        await session.commit()

        return self._issue_token(user)

    async def login(self, session: AsyncSession, data: UserLogin) -> TokenResponse:
        user = await user_repository.get_by_email(session, data.email)
        # The message for **“user not found”** and **“incorrect password”** is intentionally kept the same.

        # Otherwise, an attacker could determine whether an email address is registered by distinguishing between **“user exists but password is wrong”** and **“user does not exist.”** This helps prevent **user/email enumeration**.

        if user is None or not password_hasher.verify(data.password, user.hashed_password):
            raise AuthenticationError("Incorrect email or password.")
        if not user.is_active:
            raise AuthenticationError("This account has been deactivated.")

        return self._issue_token(user)

    def _issue_token(self, user: User) -> TokenResponse:
        access_token = token_service.create_access_token(user.id)
        return TokenResponse(access_token=access_token, user=UserRead.model_validate(user))

auth_service = AuthService()