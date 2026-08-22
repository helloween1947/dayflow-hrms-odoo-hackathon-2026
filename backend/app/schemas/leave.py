from pydantic import BaseModel, ConfigDict
from typing import Optional, Literal
from datetime import date, datetime


class LeaveCreate(BaseModel):
    leave_type: Literal["PAID", "SICK", "UNPAID"]
    start_date: date
    end_date: date
    reason: Optional[str] = None


class LeaveDecision(BaseModel):
    status: Literal["APPROVED", "REJECTED"]
    admin_comment: Optional[str] = None


class LeaveResponse(BaseModel):
    id: int
    employee_id: int
    leave_type: str
    start_date: date
    end_date: date
    reason: Optional[str] = None
    status: str
    admin_comment: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
