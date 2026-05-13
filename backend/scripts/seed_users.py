#!/usr/bin/env python3
"""Seed script to create initial users in the SQLite dev database.

Run from project root with:

    python backend/scripts/seed_users.py

The script adds `backend` to `sys.path` so imports resolve when run from the repo root.
"""
from pathlib import Path
import sys

# Ensure backend is importable when script run from repo root
sys.path.append(str(Path(__file__).resolve().parents[1]))

from sqlmodel import Session, select

from app.db import init_db, engine
from app.models.user import User as UserModel
from app.core.security import get_password_hash


def seed_users() -> None:
    init_db()

    users = [
        ("alice", "Alice Operator", "operator", "operatorpass"),
        ("bob", "Bob Analyst", "analyst", "analystpass"),
        ("carol", "Carol Researcher", "researcher", "researchpass"),
    ]

    created = 0
    with Session(engine) as session:
        for username, full_name, role, raw_pass in users:
            stmt = select(UserModel).where(UserModel.username == username)
            existing = session.exec(stmt).first()
            if existing:
                continue
            user = UserModel(
                username=username,
                full_name=full_name,
                role=role,
                hashed_password=get_password_hash(raw_pass),
            )
            session.add(user)
            created += 1
        session.commit()

    print(f"Seed complete. Created {created} new users.")


if __name__ == "__main__":
    seed_users()
