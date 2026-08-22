from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database.session import get_db
from app.models.user import User
from app.models.employee import Employee
from app.models.payroll import Payroll
from app.models.attendance import Attendance
from app.models.leave import LeaveRequest
from app.core.security import hash_password
from app.core.dependencies import get_current_user, require_admin
from app.schemas.employee import (
    EmployeeCreate, EmployeeUpdate, EmployeeSelfUpdate, EmployeeResponse,
    EmployeeDashboardResponse, DashboardWidgetResponse
)

router = APIRouter(tags=["Employees"])


# ──────────────────────────────────────────────────────────────────
# Employee Self-Service Endpoints
# ──────────────────────────────────────────────────────────────────
@router.get("/employees/me", response_model=EmployeeResponse)
def get_my_employee_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current employee's profile. Identity is derived strictly from JWT user_id.
    """
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found for this user account"
        )
    return emp


@router.patch("/employees/me", response_model=EmployeeResponse)
def update_my_employee_profile(
    update_data: EmployeeSelfUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update self-service fields (phone, address, profile_picture_url).
    Does NOT allow updating protected fields like role, salary, department, etc.
    """
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found"
        )

    if update_data.phone is not None:
        emp.phone = update_data.phone
    if update_data.address is not None:
        emp.address = update_data.address
    if update_data.profile_picture_url is not None:
        emp.profile_picture_url = update_data.profile_picture_url

    db.commit()
    db.refresh(emp)
    return emp


@router.get("/employees/me/dashboard", response_model=EmployeeDashboardResponse)
@router.get("/employee/dashboard", response_model=EmployeeDashboardResponse)
def get_my_employee_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get dynamic dashboard metrics for current employee, calculated from PostgreSQL modules.
    """
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found"
        )

    # 1. Attendance percentage
    attendances = db.query(Attendance).filter(Attendance.employee_id == emp.id).all()
    if attendances:
        present_count = sum(1 for a in attendances if a.status in ("PRESENT", "HALF_DAY"))
        attendance_pct = round((present_count / len(attendances)) * 100.0, 1)
    else:
        attendance_pct = 100.0

    # 2. Leaves count
    leaves = db.query(LeaveRequest).filter(LeaveRequest.employee_id == emp.id).all()
    total_leaves_taken = sum(1 for l in leaves if l.status == "APPROVED")
    pending_leaves = sum(1 for l in leaves if l.status == "PENDING")

    # 3. Payroll net salary
    payroll = db.query(Payroll).filter(Payroll.employee_id == emp.id).first()
    net_salary = float(payroll.net_salary) if payroll else 0.00

    # 4. Upcoming holidays
    upcoming_holidays = [
        {"name": "Labor Day", "date": "2026-09-07"},
        {"name": "Thanksgiving", "date": "2026-11-26"},
        {"name": "Winter Break", "date": "2026-12-25"},
    ]

    return EmployeeDashboardResponse(
        employee_id=emp.id,
        employee_code=emp.employee_code,
        full_name=emp.full_name,
        designation=emp.designation,
        department=emp.department,
        widgets=DashboardWidgetResponse(
            total_leaves_taken=total_leaves_taken,
            pending_leaves=pending_leaves,
            attendance_percentage=attendance_pct,
            current_net_salary=net_salary,
            upcoming_holidays=upcoming_holidays
        )
    )


# ──────────────────────────────────────────────────────────────────
# Administrative Employee Management Endpoints
# ──────────────────────────────────────────────────────────────────
@router.get("/admin/employees", response_model=List[EmployeeResponse])
def list_employees_admin(
    search: Optional[str] = Query(None, description="Search by name, email, code"),
    department: Optional[str] = Query(None, description="Filter by department"),
    is_active: Optional[bool] = Query(None, description="Filter active status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: List employees with pagination and filters.
    """
    query = db.query(Employee)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Employee.full_name.ilike(pattern)) |
            (Employee.email.ilike(pattern)) |
            (Employee.employee_code.ilike(pattern))
        )
    if department:
        query = query.filter(Employee.department == department)
    if is_active is not None:
        query = query.filter(Employee.is_active == is_active)

    offset = (page - 1) * page_size
    employees = query.order_by(Employee.id.asc()).offset(offset).limit(page_size).all()
    return employees


@router.post("/admin/employees", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee_admin(
    emp_in: EmployeeCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Create employee account and profile atomically.
    """
    existing_user = db.query(User).filter(User.email == emp_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email '{emp_in.email}' is already registered"
        )

    try:
        new_user = User(
            email=emp_in.email,
            password_hash=hash_password(emp_in.password),
            role="EMPLOYEE",
            is_active=True
        )
        db.add(new_user)
        db.flush()

        emp_code = f"EMP{new_user.id:04d}"

        new_emp = Employee(
            user_id=new_user.id,
            employee_code=emp_code,
            full_name=emp_in.full_name,
            email=emp_in.email,
            phone=emp_in.phone,
            address=emp_in.address,
            department=emp_in.department,
            designation=emp_in.designation,
            date_of_joining=emp_in.date_of_joining,
            is_active=True
        )
        db.add(new_emp)
        db.flush()

        # Create corresponding initial payroll
        new_payroll = Payroll(
            employee_id=new_emp.id,
            basic_salary=0.00,
            allowances=0.00,
            deductions=0.00,
            net_salary=0.00
        )
        db.add(new_payroll)

        db.commit()
        db.refresh(new_emp)
        return new_emp
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create employee: {str(e)}"
        )


@router.get("/admin/employees/{employee_id}", response_model=EmployeeResponse)
def get_employee_admin(
    employee_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Get employee by integer PK id.
    """
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )
    return emp


@router.put("/admin/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee_admin(
    employee_id: int,
    emp_in: EmployeeUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Update employee details.
    """
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )

    if emp_in.full_name is not None:
        emp.full_name = emp_in.full_name
    if emp_in.email is not None and emp_in.email != emp.email:
        emp.email = emp_in.email
        emp.user.email = emp_in.email
    if emp_in.department is not None:
        emp.department = emp_in.department
    if emp_in.designation is not None:
        emp.designation = emp_in.designation
    if emp_in.phone is not None:
        emp.phone = emp_in.phone
    if emp_in.address is not None:
        emp.address = emp_in.address
    if emp_in.date_of_joining is not None:
        emp.date_of_joining = emp_in.date_of_joining
    if emp_in.is_active is not None:
        emp.is_active = emp_in.is_active
        emp.user.is_active = emp_in.is_active

    db.commit()
    db.refresh(emp)
    return emp
