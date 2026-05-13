from pydantic import BaseSettings


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    PROJECT_NAME: str = "Energy Forecasting API"
    SECRET_KEY: str = "CHANGE_ME_REPLACE_WITH_STRONG_KEY"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    DATABASE_URL: str = "sqlite:///./data/dev.db"

    class Config:
        env_file = ".env"


settings = Settings()
