from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database.session import get_db
from app.models.user import User
from app.models.employee import Employee
from app.models.payroll import Payroll
from app.core.dependencies import get_current_user, require_admin
from app.schemas.payroll import PayrollUpdate, PayrollResponse

router = APIRouter(tags=["Payroll Management"])


def _get_current_employee(current_user: User, db: Session) -> Employee:
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found for this user account"
        )
    return emp


# ──────────────────────────────────────────────────────────────────
# Employee Payroll Self-Service (Read-Only)
# ──────────────────────────────────────────────────────────────────
@router.get("/payroll/me", response_model=PayrollResponse)
def get_my_payroll(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current authenticated employee's payroll breakdown.
    """
    emp = _get_current_employee(current_user, db)
    payroll = db.query(Payroll).filter(Payroll.employee_id == emp.id).first()

    if not payroll:
        # Auto-create empty payroll record if missing
        payroll = Payroll(
            employee_id=emp.id,
            basic_salary=0.00,
            allowances=0.00,
            deductions=0.00,
            net_salary=0.00
        )
        db.add(payroll)
        db.commit()
        db.refresh(payroll)

    return payroll


# ──────────────────────────────────────────────────────────────────
# Admin Payroll Endpoints
# ──────────────────────────────────────────────────────────────────
@router.get("/admin/payroll", response_model=List[PayrollResponse])
def list_payroll_admin(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: List all employee payroll records.
    """
    return db.query(Payroll).order_by(Payroll.employee_id.asc()).all()


@router.get("/admin/payroll/{employee_id}", response_model=PayrollResponse)
def get_payroll_admin(
    employee_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Get payroll details for a specific employee.
    """
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )

    payroll = db.query(Payroll).filter(Payroll.employee_id == employee_id).first()
    if not payroll:
        payroll = Payroll(
            employee_id=employee_id,
            basic_salary=0.00,
            allowances=0.00,
            deductions=0.00,
            net_salary=0.00
        )
        db.add(payroll)
        db.commit()
        db.refresh(payroll)

    return payroll


@router.put("/admin/payroll/{employee_id}", response_model=PayrollResponse)
def update_payroll_admin(
    employee_id: int,
    payroll_in: PayrollUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Update salary components for an employee.
    Calculates net_salary = basic_salary + allowances - deductions.
    """
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )

    payroll = db.query(Payroll).filter(Payroll.employee_id == employee_id).first()
    net = payroll_in.basic_salary + payroll_in.allowances - payroll_in.deductions

    if not payroll:
        payroll = Payroll(
            employee_id=employee_id,
            basic_salary=payroll_in.basic_salary,
            allowances=payroll_in.allowances,
            deductions=payroll_in.deductions,
            net_salary=net
        )
        db.add(payroll)
    else:
        payroll.basic_salary = payroll_in.basic_salary
        payroll.allowances = payroll_in.allowances
        payroll.deductions = payroll_in.deductions
        payroll.net_salary = net

    db.commit()
    db.refresh(payroll)
    return payroll
