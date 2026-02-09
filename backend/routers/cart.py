"""
Shopping cart routes.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from database import get_db
from models import CartItem, MenuItem, User
from schemas import CartItemAdd, CartItemUpdate, CartItemOut
from utils import get_current_user

router = APIRouter(prefix="/api/cart", tags=["Cart"])


@router.get("", response_model=List[CartItemOut])
def get_cart(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return (
        db.query(CartItem)
        .options(joinedload(CartItem.menu_item).joinedload(MenuItem.category))
        .filter(CartItem.user_id == user.id)
        .all()
    )


@router.post("", response_model=CartItemOut, status_code=201)
def add_to_cart(
    payload: CartItemAdd,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    menu_item = db.query(MenuItem).filter(
        MenuItem.id == payload.menu_item_id, MenuItem.is_available == True
    ).first()
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found or unavailable")

    # Check if already in cart
    existing = db.query(CartItem).filter(
        CartItem.user_id == user.id,
        CartItem.menu_item_id == payload.menu_item_id,
    ).first()

    if existing:
        existing.quantity += payload.quantity
        db.commit()
        db.refresh(existing)
        return (
            db.query(CartItem)
            .options(joinedload(CartItem.menu_item).joinedload(MenuItem.category))
            .filter(CartItem.id == existing.id)
            .first()
        )

    cart_item = CartItem(
        user_id=user.id,
        menu_item_id=payload.menu_item_id,
        quantity=payload.quantity,
    )
    db.add(cart_item)
    db.commit()
    db.refresh(cart_item)
    return (
        db.query(CartItem)
        .options(joinedload(CartItem.menu_item).joinedload(MenuItem.category))
        .filter(CartItem.id == cart_item.id)
        .first()
    )


@router.put("/{cart_item_id}", response_model=CartItemOut)
def update_cart_item(
    cart_item_id: int,
    payload: CartItemUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = db.query(CartItem).filter(
        CartItem.id == cart_item_id, CartItem.user_id == user.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if payload.quantity <= 0:
        db.delete(item)
        db.commit()
        return {"detail": "Item removed from cart"}

    item.quantity = payload.quantity
    db.commit()
    db.refresh(item)
    return (
        db.query(CartItem)
        .options(joinedload(CartItem.menu_item).joinedload(MenuItem.category))
        .filter(CartItem.id == item.id)
        .first()
    )


@router.delete("/{cart_item_id}")
def remove_from_cart(
    cart_item_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = db.query(CartItem).filter(
        CartItem.id == cart_item_id, CartItem.user_id == user.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    db.delete(item)
    db.commit()
    return {"detail": "Item removed from cart"}


@router.delete("")
def clear_cart(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db.query(CartItem).filter(CartItem.user_id == user.id).delete()
    db.commit()
    return {"detail": "Cart cleared"}
