from fastapi import APIRouter, Depends, HTTPException, Query, status, Body
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

from app.database.session import get_db
from app.models.user import User
from app.models.employee import Employee
from app.models.leave import LeaveRequest
from app.core.dependencies import get_current_user, get_optional_current_user, require_admin
from app.schemas.leave import LeaveCreate, LeaveDecision, LeaveResponse, LeaveStatusUpdate, VALID_LEAVE_TYPES, VALID_LEAVE_STATUSES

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
# 1. APPLY LEAVE API (POST /leaves)
# ──────────────────────────────────────────────────────────────────
@router.post("/leaves", status_code=status.HTTP_201_CREATED)
def apply_leave(
    leave_in: LeaveCreate,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    """
    Apply for leave.
    Validates employee_id, leave_type, date range, and overlapping active leave applications.
    """
    target_emp_id = leave_in.employee_id

    # 1. Determine & Validate employee_id
    if target_emp_id is not None:
        emp = db.query(Employee).filter(Employee.id == target_emp_id).first()
        if not emp:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Employee with ID {target_emp_id} not found"
            )
    elif current_user is not None:
        emp = _get_current_employee(current_user, db)
        target_emp_id = emp.id
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="employee_id is required in request body when unauthenticated"
        )

    # 2. Validate leave_type
    if leave_in.leave_type not in VALID_LEAVE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid leave_type '{leave_in.leave_type}'. Must be one of: 'Paid Leave', 'Sick Leave', 'Unpaid Leave'."
        )

    # 3. Validate date logic (start_date <= end_date)
    if leave_in.start_date > leave_in.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date cannot be before start date"
        )

    # 4. Check for overlapping active (Pending or Approved) leave applications for the same employee
    overlap = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == target_emp_id,
        LeaveRequest.status.in_(["Pending", "PENDING", "Approved", "APPROVED"]),
        LeaveRequest.start_date <= leave_in.end_date,
        LeaveRequest.end_date >= leave_in.start_date
    ).first()

    if overlap:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active leave request overlapping with this date range"
        )

    # 5. Create leave with initial status 'Pending'
    new_leave = LeaveRequest(
        employee_id=target_emp_id,
        leave_type=leave_in.leave_type,
        start_date=leave_in.start_date,
        end_date=leave_in.end_date,
        reason=leave_in.reason,
        status="Pending"
    )

    db.add(new_leave)
    db.commit()
    db.refresh(new_leave)

    return {
        "message": "Leave applied successfully",
        "leave_id": new_leave.id,
        "status": new_leave.status,
        "id": new_leave.id,
        "employee_id": new_leave.employee_id,
        "leave_type": new_leave.leave_type,
        "start_date": new_leave.start_date,
        "end_date": new_leave.end_date,
        "reason": new_leave.reason,
        "remarks": new_leave.remarks,
        "created_at": new_leave.created_at
    }


# ──────────────────────────────────────────────────────────────────
# 2. GET LEAVES API (GET /leaves)
# ──────────────────────────────────────────────────────────────────
@router.get("/leaves", response_model=List[LeaveResponse])
def get_leaves(
    status_filter: Optional[str] = Query(None, alias="status"),
    employee_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Get all leave records ordered by id DESC.
    Optionally filter by status or employee_id.
    """
    query = db.query(LeaveRequest)
    if status_filter:
        query = query.filter(LeaveRequest.status == status_filter)
    if employee_id:
        query = query.filter(LeaveRequest.employee_id == employee_id)

    return query.order_by(LeaveRequest.id.desc()).all()


# ──────────────────────────────────────────────────────────────────
# 3. GET CURRENT AUTHENTICATED EMPLOYEE LEAVES (GET /leaves/me)
# STATIC ROUTE DECLARED BEFORE /leaves/{leave_id}
# ──────────────────────────────────────────────────────────────────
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

    return query.order_by(LeaveRequest.id.desc()).all()


# ──────────────────────────────────────────────────────────────────
# 4. GET EMPLOYEE LEAVES (GET /employees/{employee_id}/leaves)
# ──────────────────────────────────────────────────────────────────
@router.get("/employees/{employee_id}/leaves", response_model=List[LeaveResponse])
def get_employee_leaves(
    employee_id: int,
    db: Session = Depends(get_db)
):
    """
    Verify employee exists and return that employee's leave history ordered by id DESC.
    Returns 404 if employee does not exist.
    """
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )

    return db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id
    ).order_by(LeaveRequest.id.desc()).all()


# ──────────────────────────────────────────────────────────────────
# 5. GET SINGLE LEAVE API (GET /leaves/{leave_id})
# ──────────────────────────────────────────────────────────────────
@router.get("/leaves/{leave_id}", response_model=LeaveResponse)
def get_single_leave(
    leave_id: int,
    db: Session = Depends(get_db)
):
    """
    Get details of a single leave application by leave_id.
    Returns 404 if leave application does not exist.
    """
    leave_req = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave_req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Leave request with ID {leave_id} not found"
        )
    return leave_req


# ──────────────────────────────────────────────────────────────────
# 6. APPROVE / REJECT API (PUT /leaves/{leave_id}/status)
# ──────────────────────────────────────────────────────────────────
@router.put("/leaves/{leave_id}/status", response_model=LeaveResponse)
def update_leave_status(
    leave_id: int,
    status_param: Optional[str] = Query(None, alias="status"),
    remarks_param: Optional[str] = Query(None, alias="remarks"),
    body: Optional[LeaveStatusUpdate] = Body(None),
    db: Session = Depends(get_db)
):
    """
    Approve or Reject a leave application.
    Accepts status and remarks via query parameters or JSON body.
    Only 'Approved' or 'Rejected' statuses are allowed.
    """
    new_status = status_param or (body.status if body else None)
    new_remarks = remarks_param or (body.remarks if body else (body.admin_comment if body else None))

    if not new_status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="status parameter or request body is required"
        )

    if new_status not in VALID_LEAVE_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status '{new_status}'. Allowed values: 'Approved', 'Rejected'. Cannot set 'Pending'."
        )

    leave_req = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave_req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Leave request with ID {leave_id} not found"
        )

    leave_req.status = new_status
    if new_remarks is not None:
        leave_req.remarks = new_remarks

    db.commit()
    db.refresh(leave_req)
    return leave_req


# ──────────────────────────────────────────────────────────────────
# 7. ADMIN COMPATIBILITY ROUTES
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

    return query.order_by(LeaveRequest.id.desc()).all()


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

    if leave_req.status not in ["Pending", "PENDING"]:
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
