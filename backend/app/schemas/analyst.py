from __future__ import annotations

from pydantic import BaseModel, Field


class AnalystLoginRequest(BaseModel):
    identifier: str = Field(min_length=3)
    password: str = Field(min_length=3)


class PeltRequest(BaseModel):
    penalty: float = Field(default=12.0, gt=0)
    model: str = Field(default="rbf")


class CausalImpactRequest(BaseModel):
    attack_id: int | None = None
    horizon_days: int = Field(default=7, ge=1, le=90)


class ForecastHorizonRequest(BaseModel):
    horizon_days: int = Field(default=1, ge=1, le=7)
