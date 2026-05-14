from __future__ import annotations

from sqlalchemy import (
    Column,
    Integer,
    String,
    UniqueConstraint,
    create_engine,
)
from sqlalchemy.orm import declarative_base, sessionmaker

from .core.config import settings


DATABASE_URL = settings.DATABASE_URL

# SQLite needs check_same_thread disabled for web servers
engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}, echo=False
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


class RoleFeaturePermission(Base):
    __tablename__ = "role_feature_permission"
    __table_args__ = (UniqueConstraint("role", "feature", name="uix_role_feature"),)

    id = Column(Integer, primary_key=True, index=True)
    role = Column(String, nullable=False, index=True)
    feature = Column(String, nullable=False, index=True)


class RoleDataLimits(Base):
    __tablename__ = "role_data_limits"

    id = Column(Integer, primary_key=True, index=True)
    role = Column(String, nullable=False, unique=True, index=True)
    delay_hours_min = Column(Integer, nullable=False)
    delay_hours_max = Column(Integer, nullable=False)
    granularity = Column(String, nullable=False)
    smoothing = Column(String, nullable=False)
    rounding = Column(String, nullable=False)
    max_query_period = Column(String, nullable=False)
    max_requests_per_hour = Column(Integer, nullable=True)
    max_export_rows = Column(Integer, nullable=True)


class User(Base):
    __tablename__ = "user"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, nullable=False, unique=True, index=True)
    full_name = Column(String, nullable=True)
    email = Column(String, nullable=True, unique=True, index=True)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)


# Create tables if they don't exist (safe; existing sqlite tables preserved)
def init_models() -> None:
    Base.metadata.create_all(bind=engine)


# dependency for FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Initialize on import to ensure models are present for admin endpoints
init_models()
