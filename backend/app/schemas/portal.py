from __future__ import annotations

from pydantic import BaseModel, Field


class ScenarioRequest(BaseModel):
    multiplier: float = Field(default=1.0, gt=0)
    horizon_days: int = Field(default=14, ge=1, le=90)