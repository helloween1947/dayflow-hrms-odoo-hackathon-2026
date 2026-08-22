from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.models.employee import Employee
from app.models.payroll import Payroll
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.schemas.auth import UserRegister, UserLogin, TokenResponse, CurrentUserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=CurrentUserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    """
    Public registration endpoint.
    Creates User + Employee + Payroll records atomically in PostgreSQL.
    """
    existing_user = db.query(User).filter(User.email == user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered"
        )

    # Force public registration to default to EMPLOYEE role unless specified
    assigned_role = user_in.role if user_in.role in ["ADMIN", "EMPLOYEE"] else "EMPLOYEE"

    try:
        # Create User
        new_user = User(
            email=user_in.email,
            password_hash=hash_password(user_in.password),
            role=assigned_role,
            is_active=True
        )
        db.add(new_user)
        db.flush()  # gets new_user.id

        # Generate unique employee_code e.g. EMP001
        emp_code = f"EMP{new_user.id:04d}"

        # Create corresponding Employee record
        new_emp = Employee(
            user_id=new_user.id,
            employee_code=emp_code,
            full_name=user_in.full_name,
            email=user_in.email,
            department="General",
            designation="Employee",
            is_active=True
        )
        db.add(new_emp)
        db.flush()

        # Create initial Payroll record
        new_payroll = Payroll(
            employee_id=new_emp.id,
            basic_salary=0.00,
            allowances=0.00,
            deductions=0.00,
            net_salary=0.00
        )
        db.add(new_payroll)

        db.commit()
        db.refresh(new_user)
        db.refresh(new_emp)

        return CurrentUserResponse(
            id=new_user.id,
            role=new_user.role,
            employee_id=new_emp.id,
            full_name=new_emp.full_name,
            email=new_user.email
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not complete registration: {str(e)}"
        )


@router.post("/login", response_model=TokenResponse)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user with email and password, returning JWT bearer token.
    """
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated"
        )

    emp = db.query(Employee).filter(Employee.user_id == user.id).first()
    employee_id = emp.id if emp else None
    full_name = emp.full_name if emp else "User"

    access_token = create_access_token(subject=user.id, role=user.role)

    user_info = CurrentUserResponse(
        id=user.id,
        role=user.role,
        employee_id=employee_id,
        full_name=full_name,
        email=user.email
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_info
    )


@router.get("/me", response_model=CurrentUserResponse)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Get current authenticated user profile summary.
    """
    emp = db.query(Employee).filter(Employee.user_id == current_user.id).first()
    employee_id = emp.id if emp else None
    full_name = emp.full_name if emp else "User"

    return CurrentUserResponse(
        id=current_user.id,
        role=current_user.role,
        employee_id=employee_id,
        full_name=full_name,
        email=current_user.email
    )
