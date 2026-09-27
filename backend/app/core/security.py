import json
import bcrypt
import jwt

from uuid import UUID
from datetime import datetime, timedelta, timezone
from cryptography.fernet import Fernet, InvalidToken

from backend.app.adapters.logger import logger
from backend.app.core.config import get_settings

class CredentialDecryptionError(Exception):
    """Stored credentials could not be decrypted (incorrect/changed key or corrupted data)."""

class CredentialCipher:
    """Encrypts/decrypts key-value secrets (header, env, vars)"""

    def __init__(self, key: str | None = None) -> None:
        """if the key not provided ENCRYPTION_KEY will be used"""
        """An incorrect format will trigger a validation error right here: the app will fail at startup (fail-fast)."""
        self._fernet = Fernet(key or get_settings().encryption_key)

    async def encrypt(self, secrets: dict[str, str] | None) -> str | None:
        """dict -> JSON -> encrypted token (DB Column format)"""
        if not secrets:
            return None
        payload = json.dumps(secrets, sort_keys=True).encode("utf-8")
        return self._fernet.encrypt(payload).decode("utf-8")

    async def decrypt(self, token: str | None) -> dict[str, str]:
        """Encrypted token -> dict. Empty token empty dict"""
        if not token:
            return {}
        try:
            payload = self._fernet.decrypt(token.encode("utf-8"))
        except InvalidToken as exc:
            """Only log the fact, not token or data"""
            logger.error("Credential decryption failed: wrong ENCRYPTION_KEY or corrupted data")
            raise CredentialDecryptionError(
                "Stored credentials could not be decrypted"
            ) from exc
        return json.loads(payload)

    @staticmethod
    def mask(secrets: dict[str, str] | None) -> dict[str, str]:
        """for API response shows key not values"""
        return {name: "********" for name in (secrets or {})}

class InvalidTokenError(Exception):
    """JWT missing, expired, or tampered"""

class PasswordHasher:
    """**bcrypt password hashing.** bcrypt has a hard limit of **72 bytes**. Passwords longer than 72 bytes can be silently truncated, meaning the entire password would not actually be included in the hash.

    Therefore, **reject passwords exceeding 72 bytes upfront** so users know that their complete password is not being processed."""

    MAX_PASSWORD_BYTES = 72

    def hash(self, password: str) -> str:
        encoded = password.encode("utf-8")
        if len(encoded) > self.MAX_PASSWORD_BYTES:
            raise ValueError(f"Password must be at most {self.MAX_PASSWORD_BYTES} bytes")
        return bcrypt.hashpw(encoded, bcrypt.gensalt()).decode("utf-8")

    def verify(self, password: str, hashed: str) -> bool:
        try:
            return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
        except ValueError:
            return False 

class TokenService:
    """Creates JWT access token and verify protected routes"""

    def __init__(self) -> None:
        settings = get_settings()
        self._secret = settings.jwt_secret_key
        self._algorithm = settings.jwt_algorithm
        self._expire_minutes = settings.jwt_expire_minutes

    def create_access_token(self, user_id: UUID) -> str:
        now = datetime.now(timezone.utc)
        payload = {
            "sub": str(user_id),
            "iat": now,
            "exp": now + timedelta(minutes=self._expire_minutes)
        }
        return jwt.encode(payload, self._secret, algorithm=self._algorithm)

    def decode_access_token(self, token: str) -> UUID:
        try:
            payload = jwt.decode(token, self._secret, algorithms=[self._algorithm])
        except jwt.PyJWTError as exc:
            raise InvalidTokenError("Invalid or expired token") from exc

        try:
            return UUID(payload["sub"])
        except (KeyError, ValueError) as exc:
            raise InvalidTokenError("Malformed token payload") from exc

password_hasher = PasswordHasher()
token_service = TokenService()
credential_cipher = CredentialCipher()