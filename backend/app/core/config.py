"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    """Simple settings container that avoids third-party config dependencies."""

    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "Energy Forecasting API")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "CHANGE_ME_REPLACE_WITH_STRONG_KEY")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./data/dev.db")


settings = Settings()
