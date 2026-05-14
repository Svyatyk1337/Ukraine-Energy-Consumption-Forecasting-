from typing import Optional
from pydantic import BaseModel


class FeatureCreate(BaseModel):
    role: str
    feature: str


class FeatureOut(FeatureCreate):
    id: int


class DataLimitBase(BaseModel):
    role: str
    delay_hours_min: int
    delay_hours_max: int
    granularity: str
    smoothing: str
    rounding: str
    max_query_period: str
    max_requests_per_hour: Optional[int] = None
    max_export_rows: Optional[int] = None


class DataLimitOut(DataLimitBase):
    id: int

