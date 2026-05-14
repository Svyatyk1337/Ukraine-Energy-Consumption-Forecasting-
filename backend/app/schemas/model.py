from typing import List

from pydantic import BaseModel, ConfigDict


class ModelUpload(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    name: str
    model_b64: str


class PredictRequest(BaseModel):
    instances: List[List[float]]


class PredictResponse(BaseModel):
    predictions: List[float]
