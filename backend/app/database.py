from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# ──────────────────────────────────────────────────────────────────
# Database URL
# Format: postgresql://<user>:<password>@<host>:<port>/<db_name>
# ──────────────────────────────────────────────────────────────────
DATABASE_URL = "postgresql://dayflow:dayflow123@localhost:5432/dayflow_hrms"

# ──────────────────────────────────────────────────────────────────
# Engine – manages the actual connection pool to PostgreSQL
# ──────────────────────────────────────────────────────────────────
engine = create_engine(DATABASE_URL)

# ──────────────────────────────────────────────────────────────────
# SessionLocal – a factory that creates new database sessions
# autocommit=False → we control commits manually
# autoflush=False  → we control when data is flushed to the DB
# ──────────────────────────────────────────────────────────────────
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# ──────────────────────────────────────────────────────────────────
# Base – all SQLAlchemy models will inherit from this class
# ──────────────────────────────────────────────────────────────────
Base = declarative_base()


# ──────────────────────────────────────────────────────────────────
# get_db – FastAPI dependency that provides a database session
# Defined here ONCE and imported by every route that needs DB access
# ──────────────────────────────────────────────────────────────────
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
