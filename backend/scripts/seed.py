import os
import sys
from datetime import date, timedelta
from typing import Optional
from sqlalchemy.orm import Session

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database.session import SessionLocal
from app.models.user import User
from app.models.employee import Employee
from app.models.attendance import Attendance
from app.models.leave import LeaveRequest
from app.models.payroll import Payroll
from app.core.security import hash_password


def seed_data(db: Optional[Session] = None):
    own_session = False
    if db is None:
        db = SessionLocal()
        own_session = True

    try:
        print("--- Seeding Dayflow HRMS database ---")

        # 1. Admin Account
        admin_user = db.query(User).filter(User.email == "admin@dayflow.com").first()
        if not admin_user:
            admin_user = User(
                email="admin@dayflow.com",
                password_hash=hash_password("Admin@12345"),
                role="ADMIN",
                is_active=True
            )
            db.add(admin_user)
            db.flush()

            admin_emp = Employee(
                user_id=admin_user.id,
                employee_code="ADM001",
                full_name="Admin Officer",
                email="admin@dayflow.com",
                department="Human Resources",
                designation="HR Manager",
                is_active=True
            )
            db.add(admin_emp)
            db.flush()

            db.add(Payroll(
                employee_id=admin_emp.id,
                basic_salary=100000.00,
                allowances=20000.00,
                deductions=10000.00,
                net_salary=110000.00
            ))
            print("  [+] Created Admin account: admin@dayflow.com / Admin@12345")
        else:
            print("  [=] Admin account already exists.")

        # 2. Regular Employee Account
        emp_user = db.query(User).filter(User.email == "employee@dayflow.com").first()
        if not emp_user:
            emp_user = User(
                email="employee@dayflow.com",
                password_hash=hash_password("Employee@12345"),
                role="EMPLOYEE",
                is_active=True
            )
            db.add(emp_user)
            db.flush()

            emp_record = Employee(
                user_id=emp_user.id,
                employee_code="EMP001",
                full_name="Rahul Verma",
                email="employee@dayflow.com",
                phone="+91-9876543210",
                address="Bengaluru, Karnataka",
                department="Engineering",
                designation="Backend Developer",
                date_of_joining=date(2025, 1, 15),
                is_active=True
            )
            db.add(emp_record)
            db.flush()

            # Seed Payroll
            db.add(Payroll(
                employee_id=emp_record.id,
                basic_salary=50000.00,
                allowances=10000.00,
                deductions=5000.00,
                net_salary=55000.00
            ))
            print("  [+] Created Employee account: employee@dayflow.com / Employee@12345")
        else:
            emp_record = db.query(Employee).filter(Employee.user_id == emp_user.id).first()
            print("  [=] Employee account already exists.")

        # 3. Seed Attendance Records for Employee (Rahul Verma)
        if emp_record:
            today = date.today()
            sample_statuses = [
                (today - timedelta(days=4), "PRESENT"),
                (today - timedelta(days=3), "PRESENT"),
                (today - timedelta(days=2), "HALF_DAY"),
                (today - timedelta(days=1), "LEAVE"),
                (today, "PRESENT"),
            ]

            for att_date, status_val in sample_statuses:
                existing_att = db.query(Attendance).filter(
                    Attendance.employee_id == emp_record.id,
                    Attendance.attendance_date == att_date
                ).first()

                if not existing_att:
                    db.add(Attendance(
                        employee_id=emp_record.id,
                        attendance_date=att_date,
                        status=status_val
                    ))
            print("  [+] Seeded attendance records.")

            # 4. Seed Leave Requests
            sample_leaves = [
                {
                    "leave_type": "SICK",
                    "start_date": today + timedelta(days=5),
                    "end_date": today + timedelta(days=6),
                    "reason": "Medical checkup and rest",
                    "status": "PENDING",
                    "admin_comment": None
                },
                {
                    "leave_type": "PAID",
                    "start_date": today - timedelta(days=10),
                    "end_date": today - timedelta(days=8),
                    "reason": "Family function",
                    "status": "APPROVED",
                    "admin_comment": "Approved by HR."
                },
                {
                    "leave_type": "UNPAID",
                    "start_date": today - timedelta(days=20),
                    "end_date": today - timedelta(days=18),
                    "reason": "Personal work",
                    "status": "REJECTED",
                    "admin_comment": "Insufficient team availability."
                }
            ]

            for l_data in sample_leaves:
                existing_leave = db.query(LeaveRequest).filter(
                    LeaveRequest.employee_id == emp_record.id,
                    LeaveRequest.start_date == l_data["start_date"],
                    LeaveRequest.end_date == l_data["end_date"]
                ).first()

                if not existing_leave:
                    db.add(LeaveRequest(
                        employee_id=emp_record.id,
                        leave_type=l_data["leave_type"],
                        start_date=l_data["start_date"],
                        end_date=l_data["end_date"],
                        reason=l_data["reason"],
                        status=l_data["status"],
                        admin_comment=l_data["admin_comment"]
                    ))
            print("  [+] Seeded leave requests (Pending, Approved, Rejected).")

        db.commit()
        print("[SUCCESS] Database seeding complete!")
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Error during seeding: {e}")
        raise e
    finally:
        if own_session:
            db.close()


if __name__ == "__main__":
    seed_data()
