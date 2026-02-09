"""
Review routes: customers can leave reviews, public can view reviews.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from database import get_db
from models import Review, MenuItem, User, Order, OrderItem
from schemas import ReviewCreate, ReviewOut
from utils import get_current_user

router = APIRouter(prefix="/api/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewOut, status_code=201)
def create_review(
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # Check menu item exists
    item = db.query(MenuItem).filter(MenuItem.id == payload.menu_item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    # Check that user has a DELIVERED order containing this menu item
    delivered_order = (
        db.query(Order)
        .join(OrderItem, Order.id == OrderItem.order_id)
        .filter(
            Order.user_id == user.id,
            Order.status == "delivered",
            OrderItem.menu_item_id == payload.menu_item_id,
        )
        .first()
    )
    if not delivered_order:
        raise HTTPException(
            status_code=400,
            detail="You can only review items from delivered orders"
        )

    # Check if user already reviewed this item
    existing = db.query(Review).filter(
        Review.user_id == user.id,
        Review.menu_item_id == payload.menu_item_id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already reviewed this item")

    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")

    review = Review(user_id=user.id, **payload.model_dump())
    db.add(review)
    db.flush()

    # Update menu item average rating
    avg_rating = db.query(func.avg(Review.rating)).filter(
        Review.menu_item_id == payload.menu_item_id
    ).scalar() or 0.0
    total_reviews = db.query(func.count(Review.id)).filter(
        Review.menu_item_id == payload.menu_item_id
    ).scalar() or 0

    item.rating = round(float(avg_rating), 1)
    item.total_reviews = total_reviews

    db.commit()
    db.refresh(review)

    return db.query(Review).options(joinedload(Review.user)).filter(Review.id == review.id).first()


@router.get("/item/{menu_item_id}", response_model=List[ReviewOut])
def get_reviews_for_item(
    menu_item_id: int,
    db: Session = Depends(get_db),
):
    return (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.menu_item_id == menu_item_id)
        .order_by(Review.created_at.desc())
        .all()
    )


@router.get("", response_model=List[ReviewOut])
def list_all_reviews(
    db: Session = Depends(get_db),
):
    return (
        db.query(Review)
        .options(joinedload(Review.user))
        .order_by(Review.created_at.desc())
        .limit(50)
        .all()
    )


@router.get("/my-reviewable", response_model=List[int])
def get_reviewable_items(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Return menu_item_ids from delivered orders that the user hasn't reviewed yet."""
    delivered_item_ids = (
        db.query(OrderItem.menu_item_id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(Order.user_id == user.id, Order.status == "delivered")
        .distinct()
        .all()
    )
    delivered_ids = {row[0] for row in delivered_item_ids}

    already_reviewed = (
        db.query(Review.menu_item_id)
        .filter(Review.user_id == user.id)
        .all()
    )
    reviewed_ids = {row[0] for row in already_reviewed}

    return list(delivered_ids - reviewed_ids)


@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    if review.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    menu_item_id = review.menu_item_id
    db.delete(review)

    # Recalculate rating
    avg_rating = db.query(func.avg(Review.rating)).filter(
        Review.menu_item_id == menu_item_id
    ).scalar() or 0.0
    total_reviews = db.query(func.count(Review.id)).filter(
        Review.menu_item_id == menu_item_id
    ).scalar() or 0

    item = db.query(MenuItem).filter(MenuItem.id == menu_item_id).first()
    if item:
        item.rating = round(float(avg_rating), 1)
        item.total_reviews = total_reviews

    db.commit()
    return {"detail": "Review deleted"}
