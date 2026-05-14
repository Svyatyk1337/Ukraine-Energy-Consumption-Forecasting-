from __future__ import annotations

import logging
import sqlite3
from pathlib import Path
from typing import Generator

from .core.config import settings

logger = logging.getLogger(__name__)

USER_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS user (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    full_name TEXT,
    hashed_password TEXT NOT NULL,
    role TEXT NOT NULL
)
"""

ROLE_PERMISSION_SQL = """
CREATE TABLE IF NOT EXISTS role_permission (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    UNIQUE(role, resource, action)
)
"""

ROLE_FEATURE_PERMISSION_SQL = """
CREATE TABLE IF NOT EXISTS role_feature_permission (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    feature TEXT NOT NULL,
    UNIQUE(role, feature)
)
"""

ROLE_DATA_LIMITS_SQL = """
CREATE TABLE IF NOT EXISTS role_data_limits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL UNIQUE,
    delay_hours_min INTEGER NOT NULL,
    delay_hours_max INTEGER NOT NULL,
    granularity TEXT NOT NULL,
    smoothing TEXT NOT NULL,
    rounding TEXT NOT NULL,
    max_query_period TEXT NOT NULL,
    max_requests_per_hour INTEGER,
    max_export_rows INTEGER
)
"""

def get_database_path() -> Path:
    """Return the project-local SQLite database path from configuration."""
    database_url = settings.DATABASE_URL
    prefix = "sqlite:///"
    if not database_url.startswith(prefix):
        raise ValueError(f"Unsupported database URL: {database_url}")

    raw_path = database_url[len(prefix) :]
    if raw_path.startswith("./"):
        raw_path = raw_path[2:]
    return Path(raw_path)


def _connect() -> sqlite3.Connection:
    """Open a SQLite connection with row access by column name."""
    database_path = get_database_path()
    database_path.parent.mkdir(parents=True, exist_ok=True)
    # Allow connections to be used across threads from the web server.
    connection = sqlite3.connect(database_path, check_same_thread=False)
    connection.row_factory = sqlite3.Row
    return connection


def get_connection() -> Generator[sqlite3.Connection, None, None]:
    """Yield a managed SQLite connection for FastAPI dependencies."""
    connection = _connect()
    try:
        yield connection
    finally:
        connection.close()


def init_db() -> None:
    """Create the tables required by the application if they are missing."""
    with _connect() as connection:
        connection.execute(USER_TABLE_SQL)
        connection.execute(ROLE_PERMISSION_SQL)
        connection.execute(ROLE_FEATURE_PERMISSION_SQL)
        connection.execute(ROLE_DATA_LIMITS_SQL)
        connection.commit()
    logger.info("Database initialized successfully at %s", get_database_path())


def fetch_user_by_username(
    connection: sqlite3.Connection, username: str
) -> sqlite3.Row | None:
    """Return a user row by username, or `None` if it does not exist."""
    cursor = connection.execute(
        "SELECT id, username, full_name, hashed_password, role FROM user WHERE username = ?",
        (username,),
    )
    return cursor.fetchone()


def list_users(connection: sqlite3.Connection) -> list[sqlite3.Row]:
    """Return all users ordered by username."""
    cursor = connection.execute(
        "SELECT id, username, full_name, hashed_password, role FROM user ORDER BY username"
    )
    return list(cursor.fetchall())


def insert_user(
    connection: sqlite3.Connection,
    *,
    username: str,
    full_name: str | None,
    hashed_password: str,
    role: str,
) -> sqlite3.Row:
    """Insert a new user and return the created row."""
    connection.execute(
        """
        INSERT INTO user (username, full_name, hashed_password, role)
        VALUES (?, ?, ?, ?)
        """,
        (username, full_name, hashed_password, role),
    )
    connection.commit()
    row = fetch_user_by_username(connection, username)
    if row is None:
        raise RuntimeError(f"User {username!r} was inserted but could not be reloaded")
    return row
