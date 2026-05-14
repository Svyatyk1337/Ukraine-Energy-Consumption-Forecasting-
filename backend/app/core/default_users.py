from __future__ import annotations

import sqlite3
from dataclasses import dataclass

from .security import get_password_hash


@dataclass(frozen=True)
class SeedUser:
    """User record used for the default local seed data."""

    username: str
    full_name: str
    email: str | None
    role: str
    password: str


DEFAULT_USERS = (
    SeedUser("alice", "Alice Operator", None, "operator", "operatorpass"),
    SeedUser("bob", "Bob Analyst", "bob@energy.local", "analyst", "analystpass"),
    SeedUser("carol", "Carol Researcher", "carol@energy.local", "researcher", "researchpass"),
    SeedUser("diana", "Diana Planner", "diana@energy.local", "planner", "plannerpass"),
)


def upsert_default_users(connection: sqlite3.Connection) -> int:
    """Insert or refresh the default seed users."""
    changed = 0

    for user in DEFAULT_USERS:
        connection.execute(
            """
            INSERT INTO user (username, full_name, email, hashed_password, role)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(username) DO UPDATE SET
                full_name = excluded.full_name,
                email = excluded.email,
                hashed_password = excluded.hashed_password,
                role = excluded.role
            """,
            (
                user.username,
                user.full_name,
                user.email,
                get_password_hash(user.password),
                user.role,
            ),
        )
        changed += 1

    return changed