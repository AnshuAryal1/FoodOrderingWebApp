"""
FoodieExpress — Food Ordering API
Main application entry point.
"""

import sys
import os

# Ensure backend directory is in the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from database import engine, Base, SessionLocal
from seed import seed_database

# Import routers
from routers.auth import router as auth_router
from routers.menu import router as menu_router
from routers.cart import router as cart_router
from routers.orders import router as orders_router
from routers.admin import router as admin_router
from routers.coupons import router as coupons_router
from routers.reviews import router as reviews_router

# Create tables
Base.metadata.create_all(bind=engine)

# Seed database
db = SessionLocal()
try:
    seed_database(db)
finally:
    db.close()

# App
app = FastAPI(
    title="FoodieExpress API",
    description="A modern food ordering platform with admin dashboard",
    version="1.0.0",
)

# CORS — allow frontend to talk to backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(menu_router)
app.include_router(cart_router)
app.include_router(orders_router)
app.include_router(admin_router)
app.include_router(coupons_router)
app.include_router(reviews_router)

# Serve static frontend files
FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")

app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/")
def serve_home():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))


@app.get("/admin")
def serve_admin():
    return FileResponse(os.path.join(FRONTEND_DIR, "admin", "index.html"))


@app.get("/health")
def health_check():
    return {"status": "healthy", "app": "FoodieExpress"}
