from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.user_schema import UserRegister, UserLogin, UserResponse
from app.auth.auth import hash_password, verify_password

router = APIRouter(tags=["Authentication"])


# ──────────────────────────────────────────────────────────────────
# POST /register
# ──────────────────────────────────────────────────────────────────
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user"
)
def register(user: UserRegister, db: Session = Depends(get_db)):
    # Check for duplicate email
    existing = db.query(User).filter(User.email == user.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered"
        )

    new_user = User(
        full_name=user.full_name,
        email=user.email,
        password=hash_password(user.password),   # bcrypt hash — never plaintext
        role=user.role
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# ──────────────────────────────────────────────────────────────────
# POST /login
# ──────────────────────────────────────────────────────────────────
@router.post(
    "/login",
    summary="Login with email and password"
)
def login(user: UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()

    # Use the same generic error message for both "user not found"
    # and "wrong password" to prevent user enumeration attacks
    if not db_user or not verify_password(user.password, db_user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    return {
        "message": "Login successful",
        "role": db_user.role,
        "user_id": db_user.id
    }