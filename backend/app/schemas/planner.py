from __future__ import annotations

from pydantic import BaseModel, Field


class PlannerLoginRequest(BaseModel):
    username: str
    password: str


class TwoFactorVerifyRequest(BaseModel):
    challenge_id: str
    code: str = Field(min_length=6, max_length=6)


class ScenarioCreateRequest(BaseModel):
    name: str
    attacks: int = Field(default=0, ge=0, le=100)
    temperature: float = Field(default=0.0)
    import_export: float = Field(default=0.0)
