"""
Seed the database with sample data for demo purposes.
"""

import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import User, Category, MenuItem, Order, OrderItem, Review, Coupon, ActivityLog
from utils import hash_password


def seed_database(db: Session):
    """Populate the DB with initial categories, menu items, users, orders, reviews, and coupons."""

    # Check if already seeded
    if db.query(User).first():
        return

    # --- Admin user ---
    admin = User(
        name="Admin",
        email="admin@foodie.com",
        phone="+1234567890",
        password_hash=hash_password("admin123"),
        role="admin",
        address="123 Admin Street",
    )
    db.add(admin)

    # --- Demo customers ---
    customers_data = [
        {"name": "John Doe", "email": "john@example.com", "phone": "+0987654321", "address": "456 Customer Ave"},
        {"name": "Jane Smith", "email": "jane@example.com", "phone": "+1122334455", "address": "789 Oak Lane"},
        {"name": "Mike Johnson", "email": "mike@example.com", "phone": "+2233445566", "address": "321 Pine Street"},
        {"name": "Sarah Williams", "email": "sarah@example.com", "phone": "+3344556677", "address": "654 Maple Drive"},
        {"name": "David Brown", "email": "david@example.com", "phone": "+4455667788", "address": "987 Cedar Court"},
    ]
    customers = []
    for cdata in customers_data:
        c = User(
            name=cdata["name"],
            email=cdata["email"],
            phone=cdata["phone"],
            password_hash=hash_password("customer123"),
            role="customer",
            address=cdata["address"],
        )
        db.add(c)
        customers.append(c)

    db.flush()

    # --- Categories ---
    categories_data = [
        {"name": "Burgers", "description": "Juicy and flame-grilled burgers", "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400", "sort_order": 1},
        {"name": "Pizza", "description": "Hand-tossed pizzas with fresh toppings", "image_url": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400", "sort_order": 2},
        {"name": "Sushi", "description": "Fresh and authentic Japanese sushi", "image_url": "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400", "sort_order": 3},
        {"name": "Pasta", "description": "Classic Italian pasta dishes", "image_url": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400", "sort_order": 4},
        {"name": "Salads", "description": "Fresh and healthy salad bowls", "image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400", "sort_order": 5},
        {"name": "Desserts", "description": "Sweet treats and desserts", "image_url": "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400", "sort_order": 6},
        {"name": "Beverages", "description": "Refreshing drinks and smoothies", "image_url": "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400", "sort_order": 7},
        {"name": "Indian", "description": "Flavorful Indian cuisine", "image_url": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400", "sort_order": 8},
    ]

    cats = {}
    for cdata in categories_data:
        cat = Category(**cdata)
        db.add(cat)
        db.flush()
        cats[cdata["name"]] = cat.id

    # --- Menu Items ---
    menu_items_data = [
        # Burgers
        {"name": "Classic Cheeseburger", "description": "Beef patty with cheddar cheese, lettuce, tomato, and special sauce", "price": 8.99, "category_id": cats["Burgers"], "is_veg": False, "rating": 4.5, "total_reviews": 128, "prep_time_minutes": 15, "calories": 650, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400"},
        {"name": "BBQ Bacon Burger", "description": "Smoky BBQ sauce, crispy bacon, onion rings on a beef patty", "price": 11.99, "discount_price": 9.99, "category_id": cats["Burgers"], "is_veg": False, "rating": 4.7, "total_reviews": 95, "prep_time_minutes": 18, "calories": 820, "image_url": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400"},
        {"name": "Veggie Burger", "description": "Plant-based patty with avocado, sprouts, and vegan mayo", "price": 9.99, "category_id": cats["Burgers"], "is_veg": True, "rating": 4.3, "total_reviews": 64, "prep_time_minutes": 15, "calories": 420, "image_url": "https://images.unsplash.com/photo-1520072959219-c595e6cdc07a?w=400"},

        # Pizza
        {"name": "Margherita Pizza", "description": "Classic tomato sauce, fresh mozzarella, and basil", "price": 12.99, "category_id": cats["Pizza"], "is_veg": True, "rating": 4.6, "total_reviews": 210, "prep_time_minutes": 20, "calories": 780, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400"},
        {"name": "Pepperoni Pizza", "description": "Loaded with pepperoni and melted mozzarella", "price": 14.99, "category_id": cats["Pizza"], "is_veg": False, "rating": 4.8, "total_reviews": 305, "prep_time_minutes": 22, "calories": 890, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400"},
        {"name": "BBQ Chicken Pizza", "description": "BBQ sauce, grilled chicken, red onions, and cilantro", "price": 15.99, "discount_price": 13.99, "category_id": cats["Pizza"], "is_veg": False, "rating": 4.5, "total_reviews": 156, "prep_time_minutes": 25, "calories": 850, "image_url": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400"},

        # Sushi
        {"name": "California Roll", "description": "Crab, avocado, cucumber wrapped in seasoned rice (8 pcs)", "price": 10.99, "category_id": cats["Sushi"], "is_veg": False, "rating": 4.4, "total_reviews": 89, "prep_time_minutes": 15, "calories": 350, "image_url": "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400"},
        {"name": "Salmon Nigiri", "description": "Fresh salmon over pressed vinegared rice (6 pcs)", "price": 13.99, "category_id": cats["Sushi"], "is_veg": False, "rating": 4.9, "total_reviews": 142, "prep_time_minutes": 12, "calories": 280, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1583623025817-d180a2221d0a?w=400"},

        # Pasta
        {"name": "Spaghetti Carbonara", "description": "Creamy egg sauce with pancetta and parmesan", "price": 13.99, "category_id": cats["Pasta"], "is_veg": False, "rating": 4.6, "total_reviews": 178, "prep_time_minutes": 20, "calories": 720, "image_url": "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=400"},
        {"name": "Penne Arrabbiata", "description": "Spicy tomato sauce with garlic and chili flakes", "price": 11.99, "category_id": cats["Pasta"], "is_veg": True, "rating": 4.3, "total_reviews": 93, "prep_time_minutes": 18, "calories": 540, "image_url": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400"},

        # Salads
        {"name": "Caesar Salad", "description": "Romaine lettuce, croutons, parmesan, and Caesar dressing", "price": 9.99, "category_id": cats["Salads"], "is_veg": True, "rating": 4.2, "total_reviews": 67, "prep_time_minutes": 10, "calories": 320, "image_url": "https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400"},
        {"name": "Greek Salad", "description": "Feta cheese, olives, cucumber, tomatoes with olive oil dressing", "price": 10.99, "category_id": cats["Salads"], "is_veg": True, "rating": 4.4, "total_reviews": 84, "prep_time_minutes": 10, "calories": 290, "image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400"},

        # Desserts
        {"name": "Chocolate Lava Cake", "description": "Warm chocolate cake with molten center, served with ice cream", "price": 7.99, "category_id": cats["Desserts"], "is_veg": True, "rating": 4.8, "total_reviews": 234, "prep_time_minutes": 15, "calories": 480, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400"},
        {"name": "Tiramisu", "description": "Classic Italian dessert with layers of coffee-soaked ladyfingers", "price": 8.99, "category_id": cats["Desserts"], "is_veg": True, "rating": 4.7, "total_reviews": 165, "prep_time_minutes": 5, "calories": 420, "image_url": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400"},

        # Beverages
        {"name": "Mango Smoothie", "description": "Fresh mango blended with yogurt and honey", "price": 5.99, "category_id": cats["Beverages"], "is_veg": True, "rating": 4.5, "total_reviews": 112, "prep_time_minutes": 5, "calories": 240, "image_url": "https://images.unsplash.com/photo-1546173159-315724a31696?w=400"},
        {"name": "Iced Coffee", "description": "Cold brew coffee with milk and a touch of vanilla", "price": 4.99, "category_id": cats["Beverages"], "is_veg": True, "rating": 4.3, "total_reviews": 98, "prep_time_minutes": 5, "calories": 120, "image_url": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400"},

        # Indian
        {"name": "Butter Chicken", "description": "Tender chicken in creamy tomato-butter sauce with naan", "price": 14.99, "category_id": cats["Indian"], "is_veg": False, "rating": 4.8, "total_reviews": 287, "prep_time_minutes": 25, "calories": 680, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400"},
        {"name": "Paneer Tikka Masala", "description": "Grilled paneer cubes in spiced masala gravy with rice", "price": 12.99, "category_id": cats["Indian"], "is_veg": True, "rating": 4.6, "total_reviews": 145, "prep_time_minutes": 22, "calories": 520, "image_url": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400"},
        {"name": "Chicken Biryani", "description": "Fragrant basmati rice layered with spiced chicken", "price": 13.99, "discount_price": 11.99, "category_id": cats["Indian"], "is_veg": False, "rating": 4.9, "total_reviews": 312, "prep_time_minutes": 30, "calories": 750, "is_featured": True, "image_url": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400"},
    ]

    menu_items = []
    for item_data in menu_items_data:
        mi = MenuItem(**item_data)
        db.add(mi)
        menu_items.append(mi)

    db.flush()

    # --- Sample Orders (last 30 days) ---
    statuses = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]
    payment_statuses = ["pending", "paid", "failed"]

    for i in range(25):
        customer = random.choice(customers)
        days_ago = random.randint(0, 30)
        order_date = datetime.utcnow() - timedelta(days=days_ago, hours=random.randint(0, 23))

        # Pick 1-4 random items
        order_items_count = random.randint(1, 4)
        selected_items = random.sample(menu_items, min(order_items_count, len(menu_items)))

        subtotal = 0.0
        oi_list = []
        for mi in selected_items:
            qty = random.randint(1, 3)
            price = mi.discount_price if mi.discount_price else mi.price
            subtotal += price * qty
            oi_list.append({"menu_item_id": mi.id, "quantity": qty, "price_at_order": price})

        tax = round(subtotal * 0.08, 2)
        delivery_fee = 3.99 if subtotal < 30 else 0.0
        status = random.choice(statuses)
        pay_status = "paid" if status == "delivered" else random.choice(payment_statuses)

        order = Order(
            user_id=customer.id,
            total_amount=round(subtotal, 2),
            tax_amount=tax,
            delivery_fee=delivery_fee,
            discount_amount=0.0,
            final_amount=round(subtotal + tax + delivery_fee, 2),
            status=status,
            delivery_address=customer.address,
            payment_method=random.choice(["cash_on_delivery", "card", "upi"]),
            payment_status=pay_status,
            notes="" if random.random() > 0.3 else "Please ring the bell",
            created_at=order_date,
            updated_at=order_date + timedelta(minutes=random.randint(5, 60)),
        )
        db.add(order)
        db.flush()

        for oi_data in oi_list:
            db.add(OrderItem(order_id=order.id, **oi_data))

    db.flush()

    # --- Coupons ---
    coupons = [
        Coupon(code="WELCOME20", description="20% off for new customers", discount_type="percentage", discount_value=20, min_order_amount=15.00, max_discount=10.00, usage_limit=100, is_active=True),
        Coupon(code="FLAT50", description="Flat $5 off on orders above $25", discount_type="flat", discount_value=5.00, min_order_amount=25.00, usage_limit=50, is_active=True),
        Coupon(code="FOODIE10", description="10% off on all orders", discount_type="percentage", discount_value=10, min_order_amount=10.00, max_discount=8.00, usage_limit=200, used_count=45, is_active=True),
        Coupon(code="SUMMER30", description="Summer special 30% off", discount_type="percentage", discount_value=30, min_order_amount=20.00, max_discount=15.00, usage_limit=30, is_active=False),
    ]
    for coupon in coupons:
        db.add(coupon)

    # --- Activity Logs ---
    logs = [
        ActivityLog(user_id=admin.id, action="admin_login", details="Admin logged in"),
        ActivityLog(user_id=admin.id, action="menu_item_created", details="Added Classic Cheeseburger to menu"),
        ActivityLog(user_id=admin.id, action="category_created", details="Created Burgers category"),
        ActivityLog(user_id=admin.id, action="coupon_created", details="Created WELCOME20 coupon"),
    ]
    for log in logs:
        db.add(log)

    db.commit()
    print("✅ Database seeded successfully with full demo data!")
