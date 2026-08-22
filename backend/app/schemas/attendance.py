from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import date, datetime


class AttendanceResponse(BaseModel):
    id: int
    employee_id: int
    attendance_date: date
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AttendanceAnalyticsResponse(BaseModel):
    total_records: int
    present: int
    absent: int
    half_day: int
    leave: int
    attendance_percentage: float
