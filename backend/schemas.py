"""
Pydantic schemas for request/response validation.
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# ---------- User Schemas ----------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    password: str
    address: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: str
    address: Optional[str] = None
    is_active: bool = True
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None
    role: Optional[str] = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Category Schemas ----------
class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    sort_order: int = 0


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: bool
    sort_order: int = 0

    class Config:
        from_attributes = True


# ---------- Menu Item Schemas ----------
class MenuItemCreate(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    discount_price: Optional[float] = None
    image_url: Optional[str] = None
    category_id: int
    is_veg: bool = False
    is_featured: bool = False
    prep_time_minutes: int = 20
    calories: Optional[int] = None


class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    discount_price: Optional[float] = None
    image_url: Optional[str] = None
    category_id: Optional[int] = None
    is_available: Optional[bool] = None
    is_featured: Optional[bool] = None
    is_veg: Optional[bool] = None
    prep_time_minutes: Optional[int] = None
    calories: Optional[int] = None


class MenuItemOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    price: float
    discount_price: Optional[float] = None
    image_url: Optional[str] = None
    category_id: int
    category: Optional[CategoryOut] = None
    is_available: bool
    is_featured: bool = False
    is_veg: bool
    rating: float
    total_reviews: int = 0
    prep_time_minutes: int
    calories: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Cart Schemas ----------
class CartItemAdd(BaseModel):
    menu_item_id: int
    quantity: int = 1


class CartItemUpdate(BaseModel):
    quantity: int


class CartItemOut(BaseModel):
    id: int
    menu_item_id: int
    quantity: int
    menu_item: MenuItemOut

    class Config:
        from_attributes = True


# ---------- Order Schemas ----------
class OrderCreate(BaseModel):
    delivery_address: str
    payment_method: str = "cash_on_delivery"
    notes: Optional[str] = None
    coupon_code: Optional[str] = None


class OrderStatusUpdate(BaseModel):
    status: str


class OrderPaymentUpdate(BaseModel):
    payment_status: str


class OrderItemOut(BaseModel):
    id: int
    menu_item_id: int
    quantity: int
    price_at_order: float
    menu_item: MenuItemOut

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    user_id: int
    total_amount: float
    discount_amount: float = 0.0
    tax_amount: float = 0.0
    delivery_fee: float = 0.0
    final_amount: float = 0.0
    status: str
    delivery_address: str
    payment_method: str
    payment_status: str = "pending"
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    estimated_delivery: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemOut] = []
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True


# ---------- Review Schemas ----------
class ReviewCreate(BaseModel):
    menu_item_id: int
    order_id: Optional[int] = None
    rating: int
    comment: Optional[str] = None


class ReviewOut(BaseModel):
    id: int
    user_id: int
    menu_item_id: int
    order_id: Optional[int] = None
    rating: int
    comment: Optional[str] = None
    created_at: datetime
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True


# ---------- Coupon Schemas ----------
class CouponCreate(BaseModel):
    code: str
    description: Optional[str] = None
    discount_type: str = "percentage"
    discount_value: float
    min_order_amount: float = 0.0
    max_discount: Optional[float] = None
    usage_limit: Optional[int] = None
    is_active: bool = True
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None


class CouponUpdate(BaseModel):
    code: Optional[str] = None
    description: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[float] = None
    min_order_amount: Optional[float] = None
    max_discount: Optional[float] = None
    usage_limit: Optional[int] = None
    is_active: Optional[bool] = None
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None


class CouponOut(BaseModel):
    id: int
    code: str
    description: Optional[str] = None
    discount_type: str
    discount_value: float
    min_order_amount: float
    max_discount: Optional[float] = None
    usage_limit: Optional[int] = None
    used_count: int
    is_active: bool
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class CouponApply(BaseModel):
    code: str


class CouponApplyResult(BaseModel):
    valid: bool
    discount: float = 0.0
    message: str


# ---------- Dashboard Stats ----------
class DashboardStats(BaseModel):
    total_orders: int
    total_revenue: float
    total_customers: int
    total_menu_items: int
    pending_orders: int
    orders_today: int
    revenue_today: float
    avg_order_value: float = 0.0
    total_categories: int = 0
    delivered_orders: int = 0


# ---------- Activity Log ----------
class ActivityLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Analytics ----------
class RevenueDataPoint(BaseModel):
    date: str
    revenue: float
    orders: int


class TopSellingItem(BaseModel):
    id: int
    name: str
    total_sold: int
    revenue: float


class OrderStatusCount(BaseModel):
    status: str
    count: int


class AnalyticsOut(BaseModel):
    revenue_chart: List[RevenueDataPoint] = []
    top_items: List[TopSellingItem] = []
    order_status_breakdown: List[OrderStatusCount] = []
    repeat_customer_rate: float = 0.0
