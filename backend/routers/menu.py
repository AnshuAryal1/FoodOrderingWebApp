"""
Menu and Category routes (public browsing + admin CRUD).
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from database import get_db
from models import Category, MenuItem, User
from schemas import (
    CategoryCreate, CategoryUpdate, CategoryOut,
    MenuItemCreate, MenuItemUpdate, MenuItemOut,
)
from utils import require_admin

router = APIRouter(prefix="/api", tags=["Menu"])


# ===================== Categories =====================

@router.get("/categories", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return db.query(Category).filter(Category.is_active == True).all()


@router.get("/categories/all", response_model=List[CategoryOut])
def list_all_categories(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return db.query(Category).all()


@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if db.query(Category).filter(Category.name == payload.name).first():
        raise HTTPException(status_code=400, detail="Category already exists")
    cat = Category(**payload.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{cat_id}", response_model=CategoryOut)
def update_category(
    cat_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{cat_id}")
def delete_category(
    cat_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    db.commit()
    return {"detail": "Category deleted"}


# ===================== Menu Items =====================

@router.get("/menu", response_model=List[MenuItemOut])
def list_menu_items(
    category_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    veg_only: bool = Query(False),
    db: Session = Depends(get_db),
):
    q = db.query(MenuItem).options(joinedload(MenuItem.category)).filter(
        MenuItem.is_available == True
    )
    if category_id:
        q = q.filter(MenuItem.category_id == category_id)
    if search:
        q = q.filter(MenuItem.name.ilike(f"%{search}%"))
    if veg_only:
        q = q.filter(MenuItem.is_veg == True)
    return q.order_by(MenuItem.name).all()


@router.get("/menu/all", response_model=List[MenuItemOut])
def list_all_menu_items(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return (
        db.query(MenuItem)
        .options(joinedload(MenuItem.category))
        .order_by(MenuItem.id.desc())
        .all()
    )


@router.get("/menu/{item_id}", response_model=MenuItemOut)
def get_menu_item(item_id: int, db: Session = Depends(get_db)):
    item = (
        db.query(MenuItem)
        .options(joinedload(MenuItem.category))
        .filter(MenuItem.id == item_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return item


@router.post("/menu", response_model=MenuItemOut, status_code=201)
def create_menu_item(
    payload: MenuItemCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if not db.query(Category).filter(Category.id == payload.category_id).first():
        raise HTTPException(status_code=404, detail="Category not found")
    item = MenuItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return db.query(MenuItem).options(joinedload(MenuItem.category)).filter(MenuItem.id == item.id).first()


@router.put("/menu/{item_id}", response_model=MenuItemOut)
def update_menu_item(
    item_id: int,
    payload: MenuItemUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return db.query(MenuItem).options(joinedload(MenuItem.category)).filter(MenuItem.id == item.id).first()


@router.delete("/menu/{item_id}")
def delete_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    db.delete(item)
    db.commit()
    return {"detail": "Menu item deleted"}
