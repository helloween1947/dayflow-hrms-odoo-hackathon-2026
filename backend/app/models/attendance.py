from sqlalchemy import Column, Integer, String, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Attendance(Base):
    """
    SQLAlchemy ORM model for the 'attendance' table.

    Relationships:
        - employee_id → ForeignKey to employees.id
          This enforces referential integrity: you cannot create an attendance
          record for an employee that does not exist.
    """
    __tablename__ = "attendance"

    id          = Column(Integer, primary_key=True, index=True)

    # ForeignKey links attendance records to real employees
    employee_id = Column(
        Integer,
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    date        = Column(Date, nullable=False)

    # status values: "Present", "Absent", "Late", "Half Day"
    status      = Column(String, nullable=False)

    # ORM relationship: lets you do attendance_record.employee
    employee    = relationship("Employee", backref="attendance_records")