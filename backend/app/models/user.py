from dataclasses import dataclass


@dataclass(frozen=True)
class User:
    """User record persisted in the SQLite database."""

    id: int | None
    username: str
    full_name: str | None
    hashed_password: str
    role: str
