from pydantic import BaseModel
from datetime import date
from typing import Literal


class AttendanceCreate(BaseModel):
    """
    Schema for POST /attendance/ and PUT /attendance/{id} request bodies.
    employee_id must be the integer primary key (id) of an existing employee.
    status must be one of the four accepted values.
    """
    employee_id: int
    date: date
    status: Literal["Present", "Absent", "Late", "Half Day"]


class AttendanceResponse(BaseModel):
    """
    Schema for attendance data returned in API responses.
    from_attributes=True allows Pydantic to serialize SQLAlchemy ORM objects.
    """
    id: int
    employee_id: int
    date: date
    status: str

    model_config = {"from_attributes": True}