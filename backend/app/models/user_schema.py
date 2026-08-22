from pydantic import BaseModel, EmailStr


class UserRegister(BaseModel):
    """Schema for POST /register request body."""
    full_name: str
    email: EmailStr
    password: str
    role: str


class UserLogin(BaseModel):
    """Schema for POST /login request body."""
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    """Schema for safe user data returned in API responses (no password)."""
    id: int
    full_name: str
    email: str
    role: str

    model_config = {"from_attributes": True}
