"""
Admin routes: dashboard stats, order management, user management, analytics, activity logs.
"""

from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, desc
from database import get_db
from models import Order, OrderItem, MenuItem, User, Category, Review, Coupon, ActivityLog
from schemas import (
    OrderOut, OrderStatusUpdate, OrderPaymentUpdate, DashboardStats, UserOut,
    UserUpdate, AnalyticsOut, RevenueDataPoint, TopSellingItem, OrderStatusCount,
    ActivityLogOut, ReviewOut,
)
from utils import require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


# ===================== Dashboard =====================

@router.get("/dashboard", response_model=DashboardStats)
def dashboard_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_revenue = db.query(func.sum(Order.final_amount)).scalar() or 0.0
    total_customers = db.query(func.count(User.id)).filter(User.role == "customer").scalar() or 0
    total_menu_items = db.query(func.count(MenuItem.id)).scalar() or 0
    total_categories = db.query(func.count(Category.id)).scalar() or 0
    pending_orders = (
        db.query(func.count(Order.id))
        .filter(Order.status.in_(["pending", "confirmed", "preparing"]))
        .scalar() or 0
    )
    delivered_orders = (
        db.query(func.count(Order.id))
        .filter(Order.status == "delivered")
        .scalar() or 0
    )
    orders_today = (
        db.query(func.count(Order.id))
        .filter(Order.created_at >= today_start)
        .scalar() or 0
    )
    revenue_today = (
        db.query(func.sum(Order.final_amount))
        .filter(Order.created_at >= today_start)
        .scalar() or 0.0
    )
    avg_order_value = (
        db.query(func.avg(Order.final_amount)).scalar() or 0.0
    )

    return DashboardStats(
        total_orders=total_orders,
        total_revenue=round(total_revenue, 2),
        total_customers=total_customers,
        total_menu_items=total_menu_items,
        total_categories=total_categories,
        pending_orders=pending_orders,
        delivered_orders=delivered_orders,
        orders_today=orders_today,
        revenue_today=round(revenue_today, 2),
        avg_order_value=round(avg_order_value, 2),
    )


# ===================== Orders =====================

@router.get("/orders", response_model=List[OrderOut])
def list_all_orders(
    status: str = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    q = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.menu_item).joinedload(MenuItem.category),
            joinedload(Order.user),
        )
    )
    if status:
        q = q.filter(Order.status == status)
    return q.order_by(Order.created_at.desc()).offset(offset).limit(limit).all()


@router.put("/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    valid_statuses = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]
    if payload.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")

    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = payload.status
    order.updated_at = datetime.utcnow()

    if payload.status == "delivered":
        order.payment_status = "paid"

    # Log activity
    log = ActivityLog(user_id=admin.id, action="order_status_updated", details=f"Order #{order_id} → {payload.status}")
    db.add(log)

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


@router.put("/orders/{order_id}/payment")
def update_payment_status(
    order_id: int,
    payload: OrderPaymentUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.payment_status = payload.payment_status
    order.updated_at = datetime.utcnow()
    db.commit()
    return {"detail": "Payment status updated"}


@router.get("/recent-orders", response_model=List[OrderOut])
def recent_orders(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.menu_item),
            joinedload(Order.user),
        )
        .order_by(Order.created_at.desc())
        .limit(10)
        .all()
    )


# ===================== Users =====================

@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.get("/users/{user_id}", response_model=UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(user, k, v)

    log = ActivityLog(user_id=admin.id, action="user_updated", details=f"Updated user #{user_id}")
    db.add(log)

    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role == "admin":
        raise HTTPException(status_code=400, detail="Cannot delete admin user")

    db.delete(user)
    log = ActivityLog(user_id=admin.id, action="user_deleted", details=f"Deleted user #{user_id} ({user.email})")
    db.add(log)
    db.commit()
    return {"detail": "User deleted"}


# ===================== Analytics =====================

@router.get("/analytics", response_model=AnalyticsOut)
def get_analytics(
    days: int = 30,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    start_date = datetime.utcnow() - timedelta(days=days)

    # Revenue chart (daily)
    revenue_data = []
    for i in range(days):
        day_start = (datetime.utcnow() - timedelta(days=days - 1 - i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)

        day_revenue = (
            db.query(func.sum(Order.final_amount))
            .filter(Order.created_at >= day_start, Order.created_at < day_end, Order.status != "cancelled")
            .scalar() or 0.0
        )
        day_orders = (
            db.query(func.count(Order.id))
            .filter(Order.created_at >= day_start, Order.created_at < day_end, Order.status != "cancelled")
            .scalar() or 0
        )
        revenue_data.append(RevenueDataPoint(
            date=day_start.strftime("%Y-%m-%d"),
            revenue=round(day_revenue, 2),
            orders=day_orders,
        ))

    # Top selling items
    top_items_query = (
        db.query(
            MenuItem.id,
            MenuItem.name,
            func.sum(OrderItem.quantity).label("total_sold"),
            func.sum(OrderItem.quantity * OrderItem.price_at_order).label("revenue"),
        )
        .join(OrderItem, OrderItem.menu_item_id == MenuItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(Order.created_at >= start_date, Order.status != "cancelled")
        .group_by(MenuItem.id, MenuItem.name)
        .order_by(desc("total_sold"))
        .limit(10)
        .all()
    )

    top_items = [
        TopSellingItem(id=r[0], name=r[1], total_sold=r[2] or 0, revenue=round(r[3] or 0, 2))
        for r in top_items_query
    ]

    # Order status breakdown
    status_counts = (
        db.query(Order.status, func.count(Order.id))
        .filter(Order.created_at >= start_date)
        .group_by(Order.status)
        .all()
    )
    order_status_breakdown = [
        OrderStatusCount(status=s, count=c) for s, c in status_counts
    ]

    # Repeat customer rate
    total_customers_with_orders = (
        db.query(func.count(func.distinct(Order.user_id)))
        .filter(Order.created_at >= start_date)
        .scalar() or 0
    )
    repeat_customers = (
        db.query(Order.user_id)
        .filter(Order.created_at >= start_date)
        .group_by(Order.user_id)
        .having(func.count(Order.id) > 1)
        .count()
    )
    repeat_rate = (repeat_customers / total_customers_with_orders * 100) if total_customers_with_orders > 0 else 0

    return AnalyticsOut(
        revenue_chart=revenue_data,
        top_items=top_items,
        order_status_breakdown=order_status_breakdown,
        repeat_customer_rate=round(repeat_rate, 1),
    )


# ===================== Activity Logs =====================

@router.get("/activity-logs", response_model=List[ActivityLogOut])
def get_activity_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit).all()


# ===================== Reviews (admin view) =====================

@router.get("/reviews", response_model=List[ReviewOut])
def list_all_reviews(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return (
        db.query(Review)
        .options(joinedload(Review.user))
        .order_by(Review.created_at.desc())
        .limit(100)
        .all()
    )


@router.delete("/reviews/{review_id}")
def admin_delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    db.delete(review)
    db.commit()
    return {"detail": "Review deleted"}
