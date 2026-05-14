from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...models import (
    get_db,
    RoleFeaturePermission,
    RoleDataLimits,
)
from ...schemas.policy import FeatureCreate, FeatureOut, DataLimitBase, DataLimitOut
from ...dependencies import get_current_user

router = APIRouter(prefix="/v1/admin/policy", tags=["admin:policy"])


def ensure_admin(user):
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient role for admin operations (admin required)",
        )


def ensure_admin_or_operator(user):
    if user.role not in ("admin", "operator"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient role for admin read operations (operator or admin required)",
        )


@router.get("/features", response_model=list[FeatureOut])
def list_features(db: Session = Depends(get_db), user=Depends(get_current_user)):
    ensure_admin_or_operator(user)
    rows = db.query(RoleFeaturePermission).order_by(RoleFeaturePermission.id).all()
    return [FeatureOut(id=r.id, role=r.role, feature=r.feature) for r in rows]


@router.post("/features", response_model=FeatureOut, status_code=201)
def create_feature(payload: FeatureCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ensure_admin(user)
    # prevent duplicates via DB constraint
    existing = (
        db.query(RoleFeaturePermission)
        .filter(RoleFeaturePermission.role == payload.role, RoleFeaturePermission.feature == payload.feature)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Feature permission already exists for role")
    obj = RoleFeaturePermission(role=payload.role, feature=payload.feature)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return FeatureOut(id=obj.id, role=obj.role, feature=obj.feature)


@router.delete("/features/{feature_id}", status_code=204)
def delete_feature(feature_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ensure_admin(user)
    obj = db.get(RoleFeaturePermission, feature_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Feature permission not found")
    db.delete(obj)
    db.commit()
    return None


@router.get("/limits", response_model=list[DataLimitOut])
def list_limits(db: Session = Depends(get_db), user=Depends(get_current_user)):
    ensure_admin_or_operator(user)
    rows = db.query(RoleDataLimits).order_by(RoleDataLimits.id).all()
    return [DataLimitOut(**{**r.__dict__}) for r in rows]


@router.post("/limits", response_model=DataLimitOut, status_code=201)
def upsert_limit(payload: DataLimitBase, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ensure_admin(user)
    obj = db.query(RoleDataLimits).filter(RoleDataLimits.role == payload.role).first()
    if obj:
        # update
        for k, v in payload.dict().items():
            setattr(obj, k, v)
    else:
        obj = RoleDataLimits(**payload.dict())
        db.add(obj)
    db.commit()
    db.refresh(obj)
    return DataLimitOut(**{**obj.__dict__})


@router.delete("/limits/{limit_id}", status_code=204)
def delete_limit(limit_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ensure_admin(user)
    obj = db.get(RoleDataLimits, limit_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Data limit not found")
    db.delete(obj)
    db.commit()
    return None
