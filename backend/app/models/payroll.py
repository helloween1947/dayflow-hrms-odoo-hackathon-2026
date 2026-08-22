from sqlalchemy import Column, Integer, Numeric, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class Payroll(Base):
    """
    SQLAlchemy ORM model for the 'payroll' table.
    Employee current salary structure.
    """
    __tablename__ = "payroll"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    basic_salary = Column(Numeric(12, 2), nullable=False, default=0.00)
    allowances = Column(Numeric(12, 2), nullable=False, default=0.00)
    deductions = Column(Numeric(12, 2), nullable=False, default=0.00)
    net_salary = Column(Numeric(12, 2), nullable=False)

    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    employee = relationship("Employee", back_populates="payroll")
