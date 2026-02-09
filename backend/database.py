"""
Database configuration module.
Uses SQLAlchemy ORM so the database can be easily swapped from SQLite to PostgreSQL.

To switch to PostgreSQL, simply change DATABASE_URL to:
    DATABASE_URL = "postgresql://user:password@localhost:5432/food_ordering_db"
and install psycopg2: pip install psycopg2-binary
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# SQLite for development — swap to PostgreSQL for production
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./food_ordering.db"
)

# SQLite-specific: check_same_thread only needed for SQLite
connect_args = {"check_same_thread": False} if "sqlite" in DATABASE_URL else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency that provides a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
