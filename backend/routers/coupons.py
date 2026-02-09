"""
Coupon routes: CRUD + apply/validate coupons.
"""

from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Coupon, User
from schemas import CouponCreate, CouponUpdate, CouponOut, CouponApply, CouponApplyResult
from utils import require_admin, get_current_user

router = APIRouter(prefix="/api/coupons", tags=["Coupons"])


# --- Admin CRUD ---

@router.get("", response_model=List[CouponOut])
def list_coupons(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return db.query(Coupon).order_by(Coupon.created_at.desc()).all()


@router.get("/{coupon_id}", response_model=CouponOut)
def get_coupon(
    coupon_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    return coupon


@router.post("", response_model=CouponOut, status_code=201)
def create_coupon(
    payload: CouponCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if db.query(Coupon).filter(Coupon.code == payload.code.upper()).first():
        raise HTTPException(status_code=400, detail="Coupon code already exists")
    coupon = Coupon(**payload.model_dump())
    coupon.code = coupon.code.upper()
    db.add(coupon)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.put("/{coupon_id}", response_model=CouponOut)
def update_coupon(
    coupon_id: int,
    payload: CouponUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "code" and v:
            v = v.upper()
        setattr(coupon, k, v)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/{coupon_id}")
def delete_coupon(
    coupon_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    db.delete(coupon)
    db.commit()
    return {"detail": "Coupon deleted"}


# --- Customer: validate/apply coupon ---

@router.post("/apply", response_model=CouponApplyResult)
def apply_coupon(
    payload: CouponApply,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    coupon = db.query(Coupon).filter(Coupon.code == payload.code.upper(), Coupon.is_active == True).first()
    if not coupon:
        return CouponApplyResult(valid=False, discount=0, message="Invalid coupon code")

    now = datetime.utcnow()
    if coupon.valid_from and now < coupon.valid_from:
        return CouponApplyResult(valid=False, discount=0, message="Coupon is not yet active")
    if coupon.valid_until and now > coupon.valid_until:
        return CouponApplyResult(valid=False, discount=0, message="Coupon has expired")
    if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
        return CouponApplyResult(valid=False, discount=0, message="Coupon usage limit reached")

    return CouponApplyResult(
        valid=True,
        discount=coupon.discount_value,
        message=f"Coupon applied! {coupon.discount_value}{'%' if coupon.discount_type == 'percentage' else '$'} off"
    )
