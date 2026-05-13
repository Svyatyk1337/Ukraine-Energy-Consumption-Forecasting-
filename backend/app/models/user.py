"""Lightweight user record used for database-oriented code paths.

The runtime backend uses sqlite3 helpers rather than an ORM, so this module
provides a small typed record shape instead of a table-mapped class.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class User:
    """User record persisted in the SQLite database."""

    id: int | None
    username: str
    full_name: str | None
    hashed_password: str
    role: str
