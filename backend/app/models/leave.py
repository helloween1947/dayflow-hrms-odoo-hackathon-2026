from sqlalchemy import Column, Integer, String, Text, Date, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class LeaveRequest(Base):
    """
    SQLAlchemy ORM model for the 'leave_requests' table.
    Employee time-off requests and admin decisions.
    """
    __tablename__ = "leave_requests"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id", ondelete="CASCADE"), nullable=False, index=True)
    leave_type = Column(String(20), nullable=False)  # 'PAID', 'SICK', 'UNPAID'
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="PENDING", index=True)  # 'PENDING', 'APPROVED', 'REJECTED'
    admin_comment = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    employee = relationship("Employee", back_populates="leave_requests")

    @property
    def remarks(self) -> str | None:
        return self.admin_comment

    @remarks.setter
    def remarks(self, value: str | None) -> None:
        self.admin_comment = value

