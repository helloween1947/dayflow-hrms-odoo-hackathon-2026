from fastapi import APIRouter
from app.models.user import UserRegister, UserLogin

router = APIRouter()

users = []

@router.post("/register")
def register(user: UserRegister):
    users.append(user.dict())

    return {
        "message": "User registered successfully",
        "user": user
    }

@router.post("/login")
def login(user: UserLogin):

    for u in users:
        if (
            u["email"] == user.email and
            u["password"] == user.password
        ):
            return {
                "message": "Login successful"
            }

    return {
        "message": "Invalid credentials"
    }