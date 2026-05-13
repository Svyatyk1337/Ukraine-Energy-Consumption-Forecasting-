#!/usr/bin/env python3
"""Seed the local SQLite database with initial users.

This script is standalone: it does not import the FastAPI app or `app/core`.
It creates a `user` table compatible with the current model shape and inserts
three starter users if they are missing.

Usage:

    python backend/scripts/seed_users.py
    python backend/scripts/seed_users.py --db-path /tmp/dev.db
    python backend/scripts/seed_users.py --reset
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import logging
import secrets
import sqlite3
from dataclasses import dataclass
from pathlib import Path

LOGGER = logging.getLogger(__name__)
PBKDF2_ITERATIONS = 390_000


@dataclass(frozen=True)
class SeedUser:
    """User record used for initial database seeding."""

    username: str
    full_name: str
    role: str
    password: str


DEFAULT_USERS = (
    SeedUser("alice", "Alice Operator", "operator", "operatorpass"),
    SeedUser("bob", "Bob Analyst", "analyst", "analystpass"),
    SeedUser("carol", "Carol Researcher", "researcher", "researchpass"),
)


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments."""
    parser = argparse.ArgumentParser(description="Seed the local SQLite database.")
    parser.add_argument(
        "--db-path",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "data" / "dev.db",
        help="Path to the SQLite database file.",
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Clear existing rows before inserting the default users.",
    )
    return parser.parse_args()


def hash_password(password: str, salt: bytes | None = None) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256.

    The output format is `pbkdf2_sha256$<iterations>$<salt>$<hash>`.
    """
    salt_bytes = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_bytes, PBKDF2_ITERATIONS)
    salt_text = base64.urlsafe_b64encode(salt_bytes).decode("ascii").rstrip("=")
    digest_text = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt_text}${digest_text}"


def connect(db_path: Path) -> sqlite3.Connection:
    """Open a SQLite connection with row access by column name."""
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    return connection


def ensure_schema(connection: sqlite3.Connection) -> None:
    """Create the `user` table if it does not exist."""
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS user (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            full_name TEXT,
            hashed_password TEXT NOT NULL,
            role TEXT NOT NULL
        )
        """
    )


def reset_table(connection: sqlite3.Connection) -> None:
    """Remove all rows from the `user` table."""
    connection.execute("DELETE FROM user")


def seed_users(db_path: Path, reset: bool = False) -> int:
    """Seed the database and return the number of newly inserted users."""
    db_path.parent.mkdir(parents=True, exist_ok=True)
    inserted = 0

    with connect(db_path) as connection:
        ensure_schema(connection)
        if reset:
            reset_table(connection)

        for user in DEFAULT_USERS:
            hashed_password = hash_password(user.password)
            cursor = connection.execute(
                """
                INSERT OR IGNORE INTO user (username, full_name, hashed_password, role)
                VALUES (?, ?, ?, ?)
                """,
                (user.username, user.full_name, hashed_password, user.role),
            )
            if cursor.rowcount == 1:
                inserted += 1
                LOGGER.info("Created user %s (%s)", user.username, user.role)
            else:
                LOGGER.info("User %s already exists; skipping", user.username)

        connection.commit()

    return inserted


def main() -> None:
    """CLI entry point."""
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    args = parse_args()
    created = seed_users(args.db_path, reset=args.reset)
    LOGGER.info("Seed complete. Created %s new user(s). Database: %s", created, args.db_path)


if __name__ == "__main__":
    main()
