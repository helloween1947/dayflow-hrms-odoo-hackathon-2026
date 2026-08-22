from pydantic import BaseModel, EmailStr
from typing import Optional, Literal, Dict, Any


class UserRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: Optional[Literal["ADMIN", "EMPLOYEE"]] = "EMPLOYEE"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class CurrentUserResponse(BaseModel):
    id: int
    role: str
    employee_id: Optional[int] = None
    full_name: str
    email: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: CurrentUserResponse
