from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
from typing import Any

from ...models import (
    get_db,
    RoleFeaturePermission,
    RoleDataLimits,
)
from ...schemas.policy import FeatureCreate, FeatureOut, DataLimitBase, DataLimitOut
from ...dependencies import get_current_user
from ...schemas.auth import User

router = APIRouter(prefix="/v1/admin/policy", tags=["admin:policy"])


def ensure_admin(user: User) -> None:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient role for admin operations (admin required)",
        )


def ensure_admin_or_operator(user: User) -> None:
    if user.role not in ("admin", "operator"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient role for admin read operations (operator or admin required)",
        )


def _feature_row_to_out(row: Any) -> FeatureOut:
    return FeatureOut(id=int(row.id), role=str(row.role), feature=str(row.feature))


def _limit_row_to_out(row: Any) -> DataLimitOut:
    return DataLimitOut(
        id=int(row.id),
        role=str(row.role),
        delay_hours_min=int(row.delay_hours_min),
        delay_hours_max=int(row.delay_hours_max),
        granularity=str(row.granularity),
        smoothing=str(row.smoothing),
        rounding=str(row.rounding),
        max_query_period=str(row.max_query_period),
        max_requests_per_hour=row.max_requests_per_hour,
        max_export_rows=row.max_export_rows,
    )


@router.get("/features", response_model=list[FeatureOut])
async def list_features(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ensure_admin_or_operator(user)
    rows = await run_in_threadpool(
        lambda: db.query(RoleFeaturePermission).order_by(RoleFeaturePermission.id).all()
    )
    return [_feature_row_to_out(r) for r in rows]


@router.post("/features", response_model=FeatureOut, status_code=201)
async def create_feature(payload: FeatureCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ensure_admin(user)
    existing = await run_in_threadpool(
        lambda: db.query(RoleFeaturePermission)
        .filter(RoleFeaturePermission.role == payload.role, RoleFeaturePermission.feature == payload.feature)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Feature permission already exists for role")
    obj = RoleFeaturePermission(role=payload.role, feature=payload.feature)
    await run_in_threadpool(db.add, obj)
    await run_in_threadpool(db.commit)
    await run_in_threadpool(db.refresh, obj)
    return _feature_row_to_out(obj)


@router.delete("/features/{feature_id}", status_code=204)
async def delete_feature(feature_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ensure_admin(user)
    obj = await run_in_threadpool(db.get, RoleFeaturePermission, feature_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Feature permission not found")
    await run_in_threadpool(db.delete, obj)
    await run_in_threadpool(db.commit)
    return None


@router.get("/limits", response_model=list[DataLimitOut])
async def list_limits(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ensure_admin_or_operator(user)
    rows = await run_in_threadpool(
        lambda: db.query(RoleDataLimits).order_by(RoleDataLimits.id).all()
    )
    return [_limit_row_to_out(r) for r in rows]


@router.post("/limits", response_model=DataLimitOut, status_code=201)
async def upsert_limit(payload: DataLimitBase, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ensure_admin(user)
    obj = await run_in_threadpool(
        lambda: db.query(RoleDataLimits).filter(RoleDataLimits.role == payload.role).first()
    )
    if obj:
        # update
        for k, v in payload.model_dump().items():
            setattr(obj, k, v)
    else:
        obj = RoleDataLimits(**payload.model_dump())
        await run_in_threadpool(db.add, obj)
    await run_in_threadpool(db.commit)
    await run_in_threadpool(db.refresh, obj)
    return _limit_row_to_out(obj)


@router.delete("/limits/{limit_id}", status_code=204)
async def delete_limit(limit_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ensure_admin(user)
    obj = await run_in_threadpool(db.get, RoleDataLimits, limit_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Data limit not found")
    await run_in_threadpool(db.delete, obj)
    await run_in_threadpool(db.commit)
    return None
