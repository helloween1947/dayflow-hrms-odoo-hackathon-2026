import os
import sys
import time
import unittest
from fastapi.testclient import TestClient

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app

client = TestClient(app)


class TestDayflowHRMSBackend(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        # 1. Login as Admin
        admin_login = client.post("/api/auth/login", json={
            "email": "admin@dayflow.com",
            "password": "Admin@12345"
        })
        assert admin_login.status_code == 200, f"Admin login failed: {admin_login.text}"
        data = admin_login.json()
        cls.admin_token = data["access_token"]
        cls.admin_headers = {"Authorization": f"Bearer {cls.admin_token}"}

        # 2. Login as Employee
        emp_login = client.post("/api/auth/login", json={
            "email": "employee@dayflow.com",
            "password": "Employee@12345"
        })
        assert emp_login.status_code == 200, f"Employee login failed: {emp_login.text}"
        data = emp_login.json()
        cls.emp_token = data["access_token"]
        cls.emp_headers = {"Authorization": f"Bearer {cls.emp_token}"}

    def test_01_health_check(self):
        res = client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"status": "ok"})

    def test_02_auth_me(self):
        res = client.get("/api/auth/me", headers=self.emp_headers)
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["email"], "employee@dayflow.com")
        self.assertEqual(body["role"], "EMPLOYEE")

    def test_03_authorization_restriction(self):
        # Employee attempts to call admin employee endpoint -> 403 Forbidden
        res = client.get("/api/admin/employees", headers=self.emp_headers)
        self.assertEqual(res.status_code, 403)

    def test_04_employee_profile_self_service(self):
        # Employee GET profile
        res = client.get("/api/employees/me", headers=self.emp_headers)
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["full_name"], "Rahul Verma")

        # Employee PATCH profile
        patch_res = client.patch("/api/employees/me", json={
            "phone": "+91-9998887770",
            "address": "Updated Address, Bengaluru"
        }, headers=self.emp_headers)
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.json()["phone"], "+91-9998887770")

    def test_05_admin_employee_management(self):
        # Admin list employees
        res = client.get("/api/admin/employees", headers=self.admin_headers)
        self.assertEqual(res.status_code, 200)
        employees = res.json()
        self.assertGreaterEqual(len(employees), 2)

        # Admin get single employee
        emp_res = client.get("/api/admin/employees/2", headers=self.admin_headers)
        self.assertEqual(emp_res.status_code, 200)
        self.assertEqual(emp_res.json()["email"], "employee@dayflow.com")

    def test_06_attendance_flow(self):
        # Employee attendance history
        res = client.get("/api/attendance/me", headers=self.emp_headers)
        self.assertEqual(res.status_code, 200)
        records = res.json()
        self.assertGreaterEqual(len(records), 1)

        # Admin list attendance
        admin_att = client.get("/api/admin/attendance", headers=self.admin_headers)
        self.assertEqual(admin_att.status_code, 200)
        self.assertGreaterEqual(len(admin_att.json()), 1)

    def test_07_leave_flow(self):
        # Employee get own leaves
        res = client.get("/api/leaves/me", headers=self.emp_headers)
        self.assertEqual(res.status_code, 200)
        leaves = res.json()
        self.assertGreaterEqual(len(leaves), 1)

        # Admin get all leaves
        admin_leaves = client.get("/api/admin/leaves", headers=self.admin_headers)
        self.assertEqual(admin_leaves.status_code, 200)
        all_leaves = admin_leaves.json()
        self.assertGreaterEqual(len(all_leaves), 1)

        # Find pending leave to decide
        pending = next((l for l in all_leaves if l["status"] in ["Pending", "PENDING"]), None)
        if pending:
            dec_res = client.patch(
                f"/api/admin/leaves/{pending['id']}/decision",
                json={"status": "APPROVED", "admin_comment": "Approved in automated test"},
                headers=self.admin_headers
            )
            self.assertEqual(dec_res.status_code, 200)
            self.assertEqual(dec_res.json()["status"], "APPROVED")

    def test_08_payroll_flow(self):
        # Employee get own payroll
        res = client.get("/api/payroll/me", headers=self.emp_headers)
        self.assertEqual(res.status_code, 200)
        p = res.json()
        self.assertGreater(float(p["basic_salary"]), 0)

        # Admin update employee payroll
        up_res = client.put(
            "/api/admin/payroll/2",
            json={"basic_salary": 60000.00, "allowances": 15000.00, "deductions": 5000.00},
            headers=self.admin_headers
        )
        self.assertEqual(up_res.status_code, 200)
        body = up_res.json()
        self.assertEqual(float(body["net_salary"]), 70000.0)  # 60k + 15k - 5k = 70k

    def test_09_public_registration(self):
        unique_email = f"candidate_{int(time.time())}@dayflow.com"
        reg_res = client.post("/api/auth/register", json={
            "full_name": "Test Candidate",
            "email": unique_email,
            "password": "Password@123"
        })
        self.assertEqual(reg_res.status_code, 201)
        data = reg_res.json()
        self.assertEqual(data["email"], unique_email)
        self.assertEqual(data["role"], "EMPLOYEE")


if __name__ == "__main__":
    unittest.main()
