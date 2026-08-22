from app.routers.auth import router as auth_router
from app.routers.employee import router as employee_router
from app.routers.attendance import router as attendance_router
from app.routers.leave import router as leave_router
from app.routers.payroll import router as payroll_router

__all__ = [
    "auth_router",
    "employee_router",
    "attendance_router",
    "leave_router",
    "payroll_router"
]
