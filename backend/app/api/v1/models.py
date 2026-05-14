from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from typing import Optional
from starlette.concurrency import run_in_threadpool

from ...ml import model_manager
from ...schemas.model import ModelUpload, PredictRequest, PredictResponse
from ...dependencies import get_current_user_optional, get_current_user

router = APIRouter(prefix="/v1/models", tags=["models"])


@router.get("/")
async def list_models(user: Optional[dict] = Depends(get_current_user_optional)):
    return {"models": await run_in_threadpool(model_manager.list_models)}


@router.post("/upload", status_code=201)
async def upload_model(payload: ModelUpload, user=Depends(get_current_user)):
    # only admin allowed to upload models
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin required to upload models")
    try:
        path = await run_in_threadpool(model_manager.save_from_base64, payload.name, payload.model_b64)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"saved": str(path)}


@router.post("/{name}/predict", response_model=PredictResponse)
async def predict(name: str, request: PredictRequest, user=Depends(get_current_user_optional)):
    try:
        preds = await run_in_threadpool(model_manager.predict, name, request.instances)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Model not found")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    return PredictResponse(predictions=preds)
