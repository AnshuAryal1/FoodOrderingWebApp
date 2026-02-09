# FoodieExpress — Food Ordering App

A full-stack food ordering platform with customer frontend and admin dashboard.

## Tech Stack

| Layer     | Technology                                      |
| --------- | ----------------------------------------------- |
| Backend   | **FastAPI** (Python)                             |
| Database  | **SQLite** (swap to PostgreSQL by changing 1 line) |
| ORM       | **SQLAlchemy** (database-agnostic)               |
| Auth      | **JWT** (python-jose + passlib/bcrypt)           |
| Frontend  | **HTML / CSS / JavaScript** (no frameworks)      |

## Features

### Customer Side
- Browse menu by category, search, veg-only filter
- User registration & login (JWT auth)
- Shopping cart (add, update, remove items)
- Checkout with delivery address & payment method
- Order history & status tracking
- Responsive mobile-friendly design

### Admin Dashboard
- Dashboard with stats (total orders, revenue, customers, etc.)
- Manage menu items (CRUD) with images, pricing, availability
- Manage categories (CRUD)
- View & update order statuses (pending → confirmed → preparing → out for delivery → delivered)
- View all registered customers

## Quick Start

### 1. Install Dependencies
```bash
cd food_ordering_app
pip install -r requirements.txt
```

### 2. Run the Server
```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Open in Browser
- **Customer App:** http://localhost:8000
- **Admin Dashboard:** http://localhost:8000/admin
- **API Docs:** http://localhost:8000/docs

### Demo Accounts
| Role     | Email              | Password     |
| -------- | ------------------ | ------------ |
| Admin    | admin@foodie.com   | admin123     |
| Customer | john@example.com   | customer123  |

## Switching to PostgreSQL

1. Install the PostgreSQL driver:
   ```bash
   pip install psycopg2-binary
   ```

2. In `backend/database.py`, change the `DATABASE_URL`:
   ```python
   DATABASE_URL = "postgresql://user:password@localhost:5432/food_ordering_db"
   ```

3. That's it — SQLAlchemy handles the rest!

## Project Structure

```
food_ordering_app/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py           # DB engine & session config
│   ├── models.py             # SQLAlchemy ORM models
│   ├── schemas.py            # Pydantic request/response schemas
│   ├── utils.py              # Auth utils (JWT, bcrypt)
│   ├── seed.py               # Sample data seeder
│   └── routers/
│       ├── auth.py           # Register, Login, Profile
│       ├── menu.py           # Categories & Menu CRUD
│       ├── cart.py           # Shopping cart
│       ├── orders.py         # Place & view orders
│       └── admin.py          # Admin dashboard APIs
├── frontend/
│   ├── index.html            # Customer app
│   ├── css/style.css         # Customer styles
│   ├── js/app.js             # Customer JavaScript
│   └── admin/
│       ├── index.html        # Admin dashboard
│       ├── css/admin.css     # Admin styles
│       └── js/admin.js       # Admin JavaScript
├── requirements.txt
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Login
- `GET  /api/auth/me` — Current user profile

### Menu (Public)
- `GET /api/categories` — List active categories
- `GET /api/menu` — List available menu items (with filters)
- `GET /api/menu/{id}` — Get single menu item

### Cart (Auth Required)
- `GET    /api/cart` — View cart
- `POST   /api/cart` — Add item to cart
- `PUT    /api/cart/{id}` — Update quantity
- `DELETE /api/cart/{id}` — Remove item
- `DELETE /api/cart` — Clear cart

### Orders (Auth Required)
- `POST /api/orders` — Place order from cart
- `GET  /api/orders` — My order history
- `GET  /api/orders/{id}` — Order details

### Admin (Admin Only)
- `GET  /api/admin/dashboard` — Dashboard statistics
- `GET  /api/admin/orders` — All orders (with status filter)
- `PUT  /api/admin/orders/{id}/status` — Update order status
- `GET  /api/admin/users` — List all users
- `POST /api/menu` — Create menu item
- `PUT  /api/menu/{id}` — Update menu item
- `DELETE /api/menu/{id}` — Delete menu item
- `POST /api/categories` — Create category
- `PUT  /api/categories/{id}` — Update category
- `DELETE /api/categories/{id}` — Delete category
