from pydantic import BaseModel, EmailStr


class EmployeeCreate(BaseModel):
    """Schema for POST /employees/ and PUT /employees/{id} request bodies."""
    employee_id: str
    full_name: str
    email: EmailStr
    department: str
    designation: str
    phone: str


class EmployeeResponse(BaseModel):
    """
    Schema for employee data returned in API responses.
    from_attributes=True allows Pydantic to serialize SQLAlchemy ORM objects.
    """
    id: int
    employee_id: str
    full_name: str
    email: str
    department: str
    designation: str
    phone: str

    model_config = {"from_attributes": True}
