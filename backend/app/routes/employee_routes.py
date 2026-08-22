from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.employee import Employee
from app.models.employee_schema import EmployeeCreate, EmployeeResponse

router = APIRouter(prefix="/employees", tags=["Employees"])


# ──────────────────────────────────────────────────────────────────
# POST /employees/  — Create a new employee
# ──────────────────────────────────────────────────────────────────
@router.post(
    "/",
    response_model=EmployeeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new employee"
)
def create_employee(employee: EmployeeCreate, db: Session = Depends(get_db)):
    # Guard: duplicate employee_id
    if db.query(Employee).filter(Employee.employee_id == employee.employee_id).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Employee ID '{employee.employee_id}' already exists"
        )
    # Guard: duplicate email
    if db.query(Employee).filter(Employee.email == employee.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email '{employee.email}' is already registered"
        )

    new_employee = Employee(
        employee_id=employee.employee_id,
        full_name=employee.full_name,
        email=employee.email,
        department=employee.department,
        designation=employee.designation,
        phone=employee.phone
    )

    db.add(new_employee)
    db.commit()
    db.refresh(new_employee)
    return new_employee


# ──────────────────────────────────────────────────────────────────
# GET /employees/  — List all employees
# ──────────────────────────────────────────────────────────────────
@router.get(
    "/",
    response_model=List[EmployeeResponse],
    summary="Get all employees"
)
def get_employees(db: Session = Depends(get_db)):
    return db.query(Employee).all()


# ──────────────────────────────────────────────────────────────────
# GET /employees/{id}  — Get a single employee by DB primary key
# ──────────────────────────────────────────────────────────────────
@router.get(
    "/{employee_id}",
    response_model=EmployeeResponse,
    summary="Get employee by ID"
)
def get_employee(employee_id: int, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )
    return emp


# ──────────────────────────────────────────────────────────────────
# PUT /employees/{id}  — Update an employee
# ──────────────────────────────────────────────────────────────────
@router.put(
    "/{employee_id}",
    response_model=EmployeeResponse,
    summary="Update employee details"
)
def update_employee(
    employee_id: int,
    employee: EmployeeCreate,
    db: Session = Depends(get_db)
):
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )

    emp.employee_id  = employee.employee_id
    emp.full_name    = employee.full_name
    emp.email        = employee.email
    emp.department   = employee.department
    emp.designation  = employee.designation
    emp.phone        = employee.phone

    db.commit()
    db.refresh(emp)
    return emp


# ──────────────────────────────────────────────────────────────────
# DELETE /employees/{id}  — Delete an employee
# ──────────────────────────────────────────────────────────────────
@router.delete(
    "/{employee_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete an employee"
)
def delete_employee(employee_id: int, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Employee with ID {employee_id} not found"
        )

    db.delete(emp)
    db.commit()
    return {"message": f"Employee {employee_id} deleted successfully"}
