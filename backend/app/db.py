from __future__ import annotations

import logging
import sqlite3
from pathlib import Path
from typing import Generator

from .core.config import settings
from .core.default_users import upsert_default_users

logger = logging.getLogger(__name__)

USER_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS user (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    full_name TEXT,
    email TEXT UNIQUE,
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


def _ensure_user_email_column(connection: sqlite3.Connection) -> None:
    cursor = connection.execute("PRAGMA table_info(user)")
    columns = {str(row[1]) for row in cursor.fetchall()}
    if "email" not in columns:
        connection.execute("ALTER TABLE user ADD COLUMN email TEXT")
    connection.execute("CREATE UNIQUE INDEX IF NOT EXISTS ix_user_email ON user(email)")


def _user_has_email_column(connection: sqlite3.Connection) -> bool:
    cursor = connection.execute("PRAGMA table_info(user)")
    return any(str(row[1]) == "email" for row in cursor.fetchall())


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
        _ensure_user_email_column(connection)
        connection.execute(ROLE_PERMISSION_SQL)
        connection.execute(ROLE_FEATURE_PERMISSION_SQL)
        connection.execute(ROLE_DATA_LIMITS_SQL)
        upsert_default_users(connection)
        connection.commit()
    logger.info("Database initialized successfully at %s", get_database_path())


def fetch_user_by_username(
    connection: sqlite3.Connection, username: str
) -> sqlite3.Row | None:
    """Return a user row by username, or `None` if it does not exist."""
    if _user_has_email_column(connection):
        query = "SELECT id, username, full_name, email, hashed_password, role FROM user WHERE username = ?"
    else:
        query = "SELECT id, username, full_name, hashed_password, role FROM user WHERE username = ?"
    cursor = connection.execute(query, (username,))
    return cursor.fetchone()


def list_users(connection: sqlite3.Connection) -> list[sqlite3.Row]:
    """Return all users ordered by username."""
    if _user_has_email_column(connection):
        query = "SELECT id, username, full_name, email, hashed_password, role FROM user ORDER BY username"
    else:
        query = "SELECT id, username, full_name, hashed_password, role FROM user ORDER BY username"
    cursor = connection.execute(query)
    return list(cursor.fetchall())


def insert_user(
    connection: sqlite3.Connection,
    *,
    username: str,
    full_name: str | None,
    email: str | None = None,
    hashed_password: str,
    role: str,
) -> sqlite3.Row:
    """Insert a new user and return the created row."""
    connection.execute(
        (
            """
            INSERT INTO user (username, full_name, email, hashed_password, role)
            VALUES (?, ?, ?, ?, ?)
            """
            if _user_has_email_column(connection)
            else """
            INSERT INTO user (username, full_name, hashed_password, role)
            VALUES (?, ?, ?, ?)
            """
        ),
        (username, full_name, email, hashed_password, role)
        if _user_has_email_column(connection)
        else (username, full_name, hashed_password, role),
    )
    connection.commit()
    row = fetch_user_by_username(connection, username)
    if row is None:
        raise RuntimeError(f"User {username!r} was inserted but could not be reloaded")
    return row
