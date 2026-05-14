#!/usr/bin/env python3
from __future__ import annotations

import logging
import os

from app.core.security import get_password_hash
from app.models import SessionLocal, User as DBUser

LOGGER = logging.getLogger(__name__)


def seed_admin(username: str = "admin", password: str | None = None):
    password = password or os.getenv("ADMIN_PASSWORD", "adminpass")
    db = SessionLocal()
    try:
        existing = db.query(DBUser).filter(DBUser.username == username).first()
        if existing:
            LOGGER.info("Admin user %s already exists; skipping", username)
            return 0
        hashed = get_password_hash(password)
        obj = DBUser(username=username, full_name="Administrator", hashed_password=hashed, role="admin")
        db.add(obj)
        db.commit()
        LOGGER.info("Created admin user %s", username)
        return 1
    finally:
        db.close()


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    import argparse

    parser = argparse.ArgumentParser(description="Seed an admin user into the DB")
    parser.add_argument("--username", default="admin")
    parser.add_argument("--password", default=None)
    args = parser.parse_args()
    created = seed_admin(args.username, args.password)
    LOGGER.info("Seed admin complete. Created %s new user(s).", created)


if __name__ == "__main__":
    main()
