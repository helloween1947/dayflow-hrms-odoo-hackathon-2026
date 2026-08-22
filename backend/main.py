from fastapi import FastAPI

# ──────────────────────────────────────────────────────────────────
# Database engine and Base – needed so create_all() can create tables
# ──────────────────────────────────────────────────────────────────
from app.database import Base, engine

# ──────────────────────────────────────────────────────────────────
# Import ALL models so SQLAlchemy's metadata knows about them
# before create_all() is called. Missing imports = missing tables.
# ──────────────────────────────────────────────────────────────────
from app.models.user import User                   # noqa: F401
from app.models.employee import Employee           # noqa: F401
from app.models.attendance import Attendance       # noqa: F401

# ──────────────────────────────────────────────────────────────────
# Import all routers
# ──────────────────────────────────────────────────────────────────
from app.routes.auth_routes import router as auth_router
from app.routes.employee_routes import router as employee_router
from app.routes.attendance_routes import router as attendance_router

# ──────────────────────────────────────────────────────────────────
# Create all database tables on startup (safe to call repeatedly —
# SQLAlchemy checks if tables already exist before creating them)
# ──────────────────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ──────────────────────────────────────────────────────────────────
# FastAPI application instance with Swagger metadata
# ──────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Dayflow HRMS API",
    description="Human Resource Management System — Odoo Hackathon 2026",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ──────────────────────────────────────────────────────────────────
# Register all routers
# ──────────────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(employee_router)
app.include_router(attendance_router)


# ──────────────────────────────────────────────────────────────────
# Health check endpoint
# ──────────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "message": "Dayflow HRMS Backend Running",
        "version": "1.0.0",
        "docs": "/docs"
    }