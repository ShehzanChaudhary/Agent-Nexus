import uuid
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints

Password = Annotated[str, StringConstraints(min_length=8, max_length=72)]

class UserCreate(BaseModel):
    """POST /auth/signup body."""

    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: Password

class UserLogin(BaseModel):
    """POST /auth/login body."""

    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str # lentgh-check not neccessary on login

class UserRead(BaseModel):
    """Response: Do not return hashed password"""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    is_active: bool
    created_at: datetime

class TokenResponse(BaseModel):
    """Signup/login response: token + user, in one call"""

    access_token: str
    token_type: str = "bearer"
    user: UserRead