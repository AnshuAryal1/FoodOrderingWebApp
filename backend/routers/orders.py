"""
Order routes: place orders, view order history, track orders.
"""

from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from database import get_db
from models import Order, OrderItem, CartItem, MenuItem, User, Coupon
from schemas import OrderCreate, OrderOut
from utils import get_current_user

router = APIRouter(prefix="/api/orders", tags=["Orders"])

TAX_RATE = 0.08  # 8%
FREE_DELIVERY_THRESHOLD = 30.0
DELIVERY_FEE = 3.99


@router.post("", response_model=OrderOut, status_code=201)
def place_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # Get cart items
    cart_items = (
        db.query(CartItem)
        .options(joinedload(CartItem.menu_item))
        .filter(CartItem.user_id == user.id)
        .all()
    )
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # Calculate subtotal (use discount_price if available)
    subtotal = 0.0
    for ci in cart_items:
        price = ci.menu_item.discount_price if ci.menu_item.discount_price else ci.menu_item.price
        subtotal += price * ci.quantity

    # Apply coupon
    discount_amount = 0.0
    coupon_code = None
    if payload.coupon_code:
        coupon = db.query(Coupon).filter(
            Coupon.code == payload.coupon_code.upper(),
            Coupon.is_active == True,
        ).first()
        if coupon:
            now = datetime.utcnow()
            valid = True
            if coupon.valid_from and now < coupon.valid_from:
                valid = False
            if coupon.valid_until and now > coupon.valid_until:
                valid = False
            if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
                valid = False
            if subtotal < coupon.min_order_amount:
                valid = False

            if valid:
                if coupon.discount_type == "percentage":
                    discount_amount = subtotal * (coupon.discount_value / 100)
                    if coupon.max_discount:
                        discount_amount = min(discount_amount, coupon.max_discount)
                else:
                    discount_amount = coupon.discount_value

                coupon.used_count += 1
                coupon_code = coupon.code

    # Calculate tax and delivery
    tax_amount = round((subtotal - discount_amount) * TAX_RATE, 2)
    delivery_fee = DELIVERY_FEE if subtotal < FREE_DELIVERY_THRESHOLD else 0.0
    final_amount = round(subtotal - discount_amount + tax_amount + delivery_fee, 2)

    # Create order
    order = Order(
        user_id=user.id,
        total_amount=round(subtotal, 2),
        discount_amount=round(discount_amount, 2),
        tax_amount=tax_amount,
        delivery_fee=delivery_fee,
        final_amount=final_amount,
        delivery_address=payload.delivery_address,
        payment_method=payload.payment_method,
        coupon_code=coupon_code,
        notes=payload.notes,
        estimated_delivery=datetime.utcnow() + timedelta(minutes=45),
    )
    db.add(order)
    db.flush()

    # Create order items
    for ci in cart_items:
        price = ci.menu_item.discount_price if ci.menu_item.discount_price else ci.menu_item.price
        order_item = OrderItem(
            order_id=order.id,
            menu_item_id=ci.menu_item_id,
            quantity=ci.quantity,
            price_at_order=price,
        )
        db.add(order_item)

    # Clear cart
    db.query(CartItem).filter(CartItem.user_id == user.id).delete()
    db.commit()
    db.refresh(order)

    return (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.menu_item).joinedload(MenuItem.category),
            joinedload(Order.user),
        )
        .filter(Order.id == order.id)
        .first()
    )


@router.get("", response_model=List[OrderOut])
def get_my_orders(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.menu_item).joinedload(MenuItem.category),
        )
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.menu_item).joinedload(MenuItem.category),
        )
        .filter(Order.id == order_id, Order.user_id == user.id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order
