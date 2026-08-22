from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

from app.database.session import get_db
from app.models.user import User
from app.models.employee import Employee
from app.models.leave import LeaveRequest
from app.core.dependencies import get_current_user, require_admin
from app.schemas.leave import LeaveCreate, LeaveDecision, LeaveResponse

router = APIRouter(tags=["Leave Management"])


def _get_current_employee(current_user: User, db: Session) -> Employee:
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found for this user account"
        )
    return emp


# ──────────────────────────────────────────────────────────────────
# Employee Leave Requests
# ──────────────────────────────────────────────────────────────────
@router.post("/leaves", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
def apply_leave(
    leave_in: LeaveCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Employee submits a new leave request.
    Validates date ranges and checks against overlapping active leave requests.
    """
    emp = _get_current_employee(current_user, db)

    if leave_in.start_date > leave_in.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date cannot be before start date"
        )

    # Check for overlapping active (PENDING or APPROVED) leave requests
    overlap = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == emp.id,
        LeaveRequest.status.in_(["PENDING", "APPROVED"]),
        LeaveRequest.start_date <= leave_in.end_date,
        LeaveRequest.end_date >= leave_in.start_date
    ).first()

    if overlap:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active leave request overlapping with this date range"
        )

    new_leave = LeaveRequest(
        employee_id=emp.id,
        leave_type=leave_in.leave_type,
        start_date=leave_in.start_date,
        end_date=leave_in.end_date,
        reason=leave_in.reason,
        status="PENDING"
    )

    db.add(new_leave)
    db.commit()
    db.refresh(new_leave)
    return new_leave


@router.get("/leaves/me", response_model=List[LeaveResponse])
def get_my_leaves(
    status_filter: Optional[str] = Query(None, alias="status"),
    leave_type: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current authenticated employee's leave history.
    """
    emp = _get_current_employee(current_user, db)
    query = db.query(LeaveRequest).filter(LeaveRequest.employee_id == emp.id)

    if status_filter:
        query = query.filter(LeaveRequest.status == status_filter)
    if leave_type:
        query = query.filter(LeaveRequest.leave_type == leave_type)

    return query.order_by(LeaveRequest.created_at.desc()).all()


# ──────────────────────────────────────────────────────────────────
# Admin Leave Endpoints
# ──────────────────────────────────────────────────────────────────
@router.get("/admin/leaves", response_model=List[LeaveResponse])
def list_leaves_admin(
    status_filter: Optional[str] = Query(None, alias="status"),
    employee_id: Optional[int] = Query(None),
    leave_type: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: List all leave requests with filters.
    """
    query = db.query(LeaveRequest)

    if status_filter:
        query = query.filter(LeaveRequest.status == status_filter)
    if employee_id:
        query = query.filter(LeaveRequest.employee_id == employee_id)
    if leave_type:
        query = query.filter(LeaveRequest.leave_type == leave_type)
    if start_date:
        query = query.filter(LeaveRequest.start_date >= start_date)
    if end_date:
        query = query.filter(LeaveRequest.end_date <= end_date)

    return query.order_by(LeaveRequest.created_at.desc()).all()


@router.patch("/admin/leaves/{leave_id}/decision", response_model=LeaveResponse)
def decide_leave_admin(
    leave_id: int,
    decision: LeaveDecision,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Approve or Reject a pending leave request.
    """
    leave_req = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave_req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Leave request with ID {leave_id} not found"
        )

    if leave_req.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot change decision for leave request in '{leave_req.status}' state"
        )

    leave_req.status = decision.status
    if decision.admin_comment is not None:
        leave_req.admin_comment = decision.admin_comment

    db.commit()
    db.refresh(leave_req)
    return leave_req
