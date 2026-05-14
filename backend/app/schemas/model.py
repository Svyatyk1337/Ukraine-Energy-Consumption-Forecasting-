from typing import List
from pydantic import BaseModel


class ModelUpload(BaseModel):
    name: str
    model_b64: str


class PredictRequest(BaseModel):
    instances: List[List[float]]


class PredictResponse(BaseModel):
    predictions: List[float]
