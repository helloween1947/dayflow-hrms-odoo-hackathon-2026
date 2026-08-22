from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import date, datetime


class EmployeeCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    department: str
    designation: str
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_joining: Optional[date] = None


class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_joining: Optional[date] = None
    profile_picture_url: Optional[str] = None
    is_active: Optional[bool] = None


class EmployeeSelfUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    phone: Optional[str] = None
    address: Optional[str] = None
    profile_picture_url: Optional[str] = None


class EmployeeResponse(BaseModel):
    id: int
    user_id: int
    employee_code: str
    full_name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    department: str
    designation: str
    date_of_joining: Optional[date] = None
    profile_picture_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardWidgetResponse(BaseModel):
    total_leaves_taken: int
    pending_leaves: int
    attendance_percentage: float
    current_net_salary: float
    upcoming_holidays: List[dict]


class EmployeeDashboardResponse(BaseModel):
    employee_id: int
    employee_code: str
    full_name: str
    designation: str
    department: str
    widgets: DashboardWidgetResponse
