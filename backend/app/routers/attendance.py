from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date, datetime, timezone

from app.database.session import get_db
from app.models.user import User
from app.models.employee import Employee
from app.models.attendance import Attendance
from app.core.dependencies import get_current_user, require_admin
from app.schemas.attendance import AttendanceResponse, AttendanceAnalyticsResponse

router = APIRouter(tags=["Attendance"])


def _get_current_employee(current_user: User, db: Session) -> Employee:
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee profile not found for this user account"
        )
    return emp


def _calculate_analytics(
    db: Session,
    employee_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> dict:
    query = db.query(Attendance)
    if employee_id is not None:
        query = query.filter(Attendance.employee_id == employee_id)
    if start_date is not None:
        query = query.filter(Attendance.attendance_date >= start_date)
    if end_date is not None:
        query = query.filter(Attendance.attendance_date <= end_date)

    records = query.all()
    counts = {"PRESENT": 0, "ABSENT": 0, "HALF_DAY": 0, "LEAVE": 0}

    for r in records:
        st = (r.status or "").upper().replace("-", "_").replace(" ", "_")
        if st in counts:
            counts[st] += 1
        elif "PRESENT" in st:
            counts["PRESENT"] += 1
        elif "ABSENT" in st:
            counts["ABSENT"] += 1
        elif "HALF" in st:
            counts["HALF_DAY"] += 1
        elif "LEAVE" in st:
            counts["LEAVE"] += 1

    total_records = len(records)
    denom = counts["PRESENT"] + counts["ABSENT"] + counts["HALF_DAY"]
    pct = round((counts["PRESENT"] / denom) * 100.0, 2) if denom > 0 else 0.0

    return {
        "total_records": total_records,
        "present": counts["PRESENT"],
        "absent": counts["ABSENT"],
        "half_day": counts["HALF_DAY"],
        "leave": counts["LEAVE"],
        "attendance_percentage": pct
    }


# ──────────────────────────────────────────────────────────────────
# Employee Attendance Self-Service
# ──────────────────────────────────────────────────────────────────
@router.post("/attendance/check-in", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
def check_in(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Employee check-in for today. Employee identity is strictly derived from JWT.
    """
    emp = _get_current_employee(current_user, db)
    today = date.today()
    now_utc = datetime.now(timezone.utc)

    existing = db.query(Attendance).filter(
        Attendance.employee_id == emp.id,
        Attendance.attendance_date == today
    ).first()

    if existing:
        if existing.check_in is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"You have already checked in for today ({today})"
            )
        existing.check_in = now_utc
        existing.status = "PRESENT"
        db.commit()
        db.refresh(existing)
        return existing
    else:
        new_att = Attendance(
            employee_id=emp.id,
            attendance_date=today,
            check_in=now_utc,
            status="PRESENT"
        )
        db.add(new_att)
        db.commit()
        db.refresh(new_att)
        return new_att


@router.post("/attendance/check-out", response_model=AttendanceResponse)
def check_out(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Employee check-out for today. Requires an existing check-in for today.
    """
    emp = _get_current_employee(current_user, db)
    today = date.today()
    now_utc = datetime.now(timezone.utc)

    existing = db.query(Attendance).filter(
        Attendance.employee_id == emp.id,
        Attendance.attendance_date == today
    ).first()

    if not existing or existing.check_in is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot check out without checking in first"
        )

    if existing.check_out is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already checked out for today"
        )

    existing.check_out = now_utc
    db.commit()
    db.refresh(existing)
    return existing


@router.get("/attendance/me", response_model=List[AttendanceResponse])
def get_my_attendance(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current authenticated employee's attendance history.
    """
    emp = _get_current_employee(current_user, db)
    query = db.query(Attendance).filter(Attendance.employee_id == emp.id)

    if start_date:
        query = query.filter(Attendance.attendance_date >= start_date)
    if end_date:
        query = query.filter(Attendance.attendance_date <= end_date)

    return query.order_by(Attendance.attendance_date.desc()).all()


@router.get("/attendance/analytics", response_model=AttendanceAnalyticsResponse)
@router.get("/attendance/me/analytics", response_model=AttendanceAnalyticsResponse)
def get_my_attendance_analytics(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get attendance analytics and metrics for the current authenticated employee.
    """
    emp = _get_current_employee(current_user, db)
    return _calculate_analytics(db, employee_id=emp.id, start_date=start_date, end_date=end_date)


# ──────────────────────────────────────────────────────────────────
# Admin Attendance Endpoints
# ──────────────────────────────────────────────────────────────────
@router.get("/admin/attendance/analytics", response_model=AttendanceAnalyticsResponse)
def get_admin_attendance_analytics(
    employee_id: Optional[int] = Query(None, description="Filter by employee PK id"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: View attendance analytics across all employees or filtered by employee.
    """
    return _calculate_analytics(db, employee_id=employee_id, start_date=start_date, end_date=end_date)


@router.get("/admin/attendance", response_model=List[AttendanceResponse])
def list_attendance_admin(
    employee_id: Optional[int] = Query(None, description="Filter by employee PK id"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: View all attendance records across employees with filters.
    """
    query = db.query(Attendance)

    if employee_id:
        query = query.filter(Attendance.employee_id == employee_id)
    if start_date:
        query = query.filter(Attendance.attendance_date >= start_date)
    if end_date:
        query = query.filter(Attendance.attendance_date <= end_date)
    if status_filter:
        query = query.filter(Attendance.status == status_filter)

    return query.order_by(Attendance.attendance_date.desc()).all()


@router.get("/admin/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record_admin(
    attendance_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin only: Get attendance record by primary key ID.
    """
    record = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attendance record with ID {attendance_id} not found"
        )
    return record
