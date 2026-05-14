#!/usr/bin/env python3
from __future__ import annotations

import argparse
import logging
import sqlite3
from pathlib import Path
from typing import Tuple

from app.core.policy import FEATURE_PERMISSIONS, ROLE_DATA_LIMITS

LOGGER = logging.getLogger(__name__)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Seed policy-related tables in the local SQLite DB.")
    parser.add_argument(
        "--db-path",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "data" / "dev.db",
        help="Path to the SQLite database file.",
    )
    parser.add_argument(
        "--reset", action="store_true", help="Clear existing policy rows before inserting defaults."
    )
    return parser.parse_args()


def connect(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn


def ensure_tables(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS role_feature_permission (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL,
            feature TEXT NOT NULL,
            UNIQUE(role, feature)
        )
        """
    )
    conn.execute(
        """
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
    )


def seed_policy(conn: sqlite3.Connection, reset: bool = False) -> Tuple[int, int]:
    if reset:
        conn.execute("DELETE FROM role_feature_permission")
        conn.execute("DELETE FROM role_data_limits")
    inserted_features = 0
    inserted_limits = 0

    for feature, roles in FEATURE_PERMISSIONS.items():
        for role in roles:
            cur = conn.execute(
                "INSERT OR IGNORE INTO role_feature_permission (role, feature) VALUES (?, ?)", (role, feature)
            )
            if cur.rowcount == 1:
                inserted_features += 1

    for role, limits in ROLE_DATA_LIMITS.items():
        cur = conn.execute(
            "INSERT OR IGNORE INTO role_data_limits (role, delay_hours_min, delay_hours_max, granularity, smoothing, rounding, max_query_period, max_requests_per_hour, max_export_rows) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                role,
                limits.delay_hours_min,
                limits.delay_hours_max,
                limits.granularity,
                limits.smoothing,
                limits.rounding,
                limits.max_query_period,
                limits.max_requests_per_hour,
                limits.max_export_rows,
            ),
        )
        if cur.rowcount == 1:
            inserted_limits += 1

    conn.commit()
    return inserted_features, inserted_limits


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    args = parse_args()
    conn = connect(args.db_path)
    try:
        ensure_tables(conn)
        f, l = seed_policy(conn, reset=args.reset)
        LOGGER.info("Seeded %d feature-permissions and %d data-limit rows into %s", f, l, args.db_path)
    finally:
        conn.close()


if __name__ == "__main__":
    main()
