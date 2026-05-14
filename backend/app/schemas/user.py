from pydantic import BaseModel, Field


class UserBase(BaseModel):
    """Shared user fields."""

    username: str
    full_name: str | None = None
    email: str | None = None
    role: str


class UserCreate(UserBase):
    """Payload used to create a new user."""

    password: str = Field(min_length=8)


class UserRead(UserBase):
    """User representation returned by API responses."""


class UserUpdate(BaseModel):
    full_name: str | None = None
    role: str | None = None
    password: str | None = None
