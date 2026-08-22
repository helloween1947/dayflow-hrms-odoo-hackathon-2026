from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional
from datetime import date, datetime


VALID_LEAVE_TYPES = {"Paid Leave", "Sick Leave", "Unpaid Leave", "PAID", "SICK", "UNPAID"}
VALID_LEAVE_STATUSES = {"Approved", "Rejected", "APPROVED", "REJECTED"}


class LeaveCreate(BaseModel):
    employee_id: Optional[int] = None
    leave_type: str
    start_date: date
    end_date: date
    reason: Optional[str] = None

    @field_validator("leave_type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        if v not in VALID_LEAVE_TYPES:
            raise ValueError(f"Invalid leave_type '{v}'. Must be one of: 'Paid Leave', 'Sick Leave', 'Unpaid Leave'.")
        return v


class LeaveStatusUpdate(BaseModel):
    status: str
    remarks: Optional[str] = None
    admin_comment: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in VALID_LEAVE_STATUSES:
            raise ValueError(f"Invalid status '{v}'. Must be one of: 'Approved', 'Rejected'. Cannot set 'Pending'.")
        return v


class LeaveDecision(BaseModel):
    status: str
    admin_comment: Optional[str] = None


class LeaveResponse(BaseModel):
    id: int
    employee_id: int
    leave_type: str
    start_date: date
    end_date: date
    reason: Optional[str] = None
    status: str
    remarks: Optional[str] = None
    admin_comment: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class LeaveApplyResponse(BaseModel):
    message: str
    leave_id: int
    status: str
    id: int
    employee_id: int
    leave_type: str
    start_date: date
    end_date: date
    reason: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime

