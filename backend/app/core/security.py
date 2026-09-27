import json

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

credential_cipher = CredentialCipher()