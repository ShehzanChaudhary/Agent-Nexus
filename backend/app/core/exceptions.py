class AppError(Exception):
    """The **base exception for all domain errors**. HTTP status-code mapping is handled separately by the **exception handlers**."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotFoundError(AppError):
    """Record does not exist (-> 404)."""


class ConflictError(AppError):
    """Record already exist (-> 409)."""

class AuthenticationError(AppError):
    """Wrong email/password, or invalid/expired token (-> 401)."""