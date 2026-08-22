from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers.auth import router as auth_router
from app.routers.employee import router as employee_router
from app.routers.attendance import router as attendance_router
from app.routers.leave import router as leave_router
from app.routers.payroll import router as payroll_router

app = FastAPI(
    title="Dayflow HRMS API",
    description="Unified Backend API for Dayflow HRMS — Odoo Hackathon 2026",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ──────────────────────────────────────────────────────────────────
# CORS Middleware Configuration
# ──────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ──────────────────────────────────────────────────────────────────
# Router Inclusion under /api prefix
# ──────────────────────────────────────────────────────────────────
app.include_router(auth_router, prefix="/api")
app.include_router(employee_router, prefix="/api")
app.include_router(attendance_router, prefix="/api")
app.include_router(leave_router, prefix="/api")
app.include_router(payroll_router, prefix="/api")

# Health Check Router
health_router = APIRouter(prefix="/api", tags=["Health"])


@health_router.get("/health")
def health_check():
    """
    Service health check endpoint.
    """
    return {"status": "ok"}


app.include_router(health_router)


# Root redirect / summary
@app.get("/", tags=["Health"])
def root():
    return {
        "message": "Dayflow HRMS Unified Backend API",
        "docs": "/docs",
        "health": "/api/health"
    }
