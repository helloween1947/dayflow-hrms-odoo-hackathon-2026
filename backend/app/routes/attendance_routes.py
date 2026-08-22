from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db                          # shared — not duplicated
from app.models.attendance import Attendance
from app.models.employee import Employee
from app.models.attendance_schema import AttendanceCreate, AttendanceResponse

router = APIRouter(prefix="/attendance", tags=["Attendance"])


# ──────────────────────────────────────────────────────────────────
# POST /attendance/  — Create a new attendance record
# ──────────────────────────────────────────────────────────────────
@router.post(
    "/",
    response_model=AttendanceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Mark attendance for an employee"
)
def create_attendance(attendance: AttendanceCreate, db: Session = Depends(get_db)):
    # Guard: employee must exist before marking attendance
    employee = db.query(Employee).filter(Employee.id == attendance.employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {attendance.employee_id} not found"
        )

    # Guard: prevent duplicate attendance for same employee on same date
    existing = db.query(Attendance).filter(
        Attendance.employee_id == attendance.employee_id,
        Attendance.date == attendance.date
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attendance already recorded for employee {attendance.employee_id} on {attendance.date}"
        )

    new_attendance = Attendance(
        employee_id=attendance.employee_id,
        date=attendance.date,
        status=attendance.status
    )

    db.add(new_attendance)
    db.commit()
    db.refresh(new_attendance)
    return new_attendance                   # serialized via AttendanceResponse


# ──────────────────────────────────────────────────────────────────
# GET /attendance/  — List all attendance records
# ──────────────────────────────────────────────────────────────────
@router.get(
    "/",
    response_model=List[AttendanceResponse],
    summary="Get all attendance records"
)
def get_attendance(db: Session = Depends(get_db)):
    return db.query(Attendance).all()


# ──────────────────────────────────────────────────────────────────
# GET /attendance/{id}  — Get a single attendance record
# ──────────────────────────────────────────────────────────────────
@router.get(
    "/{attendance_id}",
    response_model=AttendanceResponse,
    summary="Get attendance record by ID"
)
def get_attendance_record(attendance_id: int, db: Session = Depends(get_db)):
    record = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attendance record with ID {attendance_id} not found"
        )
    return record


# ──────────────────────────────────────────────────────────────────
# PUT /attendance/{id}  — Update an attendance record
# ──────────────────────────────────────────────────────────────────
@router.put(
    "/{attendance_id}",
    response_model=AttendanceResponse,
    summary="Update an attendance record"
)
def update_attendance(
    attendance_id: int,
    attendance: AttendanceCreate,
    db: Session = Depends(get_db)
):
    record = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attendance record with ID {attendance_id} not found"
        )

    record.employee_id = attendance.employee_id
    record.date        = attendance.date
    record.status      = attendance.status

    db.commit()
    db.refresh(record)
    return record


# ──────────────────────────────────────────────────────────────────
# DELETE /attendance/{id}  — Delete an attendance record
# ──────────────────────────────────────────────────────────────────
@router.delete(
    "/{attendance_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete an attendance record"
)
def delete_attendance(attendance_id: int, db: Session = Depends(get_db)):
    record = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attendance record with ID {attendance_id} not found"
        )

    db.delete(record)
    db.commit()
    return {"message": f"Attendance record {attendance_id} deleted successfully"}