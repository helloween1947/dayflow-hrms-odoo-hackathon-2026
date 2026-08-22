from sqlalchemy import Column, Integer, String
from app.database import Base


class Employee(Base):
    """
    SQLAlchemy ORM model for the 'employees' table.
    """
    __tablename__ = "employees"

    id          = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String, unique=True, nullable=False, index=True)
    full_name   = Column(String, nullable=False)
    email       = Column(String, unique=True, nullable=False, index=True)
    department  = Column(String, nullable=False)
    designation = Column(String, nullable=False)
    phone       = Column(String, nullable=False)
