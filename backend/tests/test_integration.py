import time
import pytest
from app.core.security import create_access_token


def test_01_health_check(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_02_auth_me(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/auth/me", headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert body["email"] == "employee@dayflow.com"
    assert body["role"] == "EMPLOYEE"


def test_03_authorization_restriction(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/admin/employees", headers=headers)
    assert res.status_code == 403


def test_04_employee_profile_self_service(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/employees/me", headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert body["full_name"] == "Rahul Verma"

    patch_res = client.patch("/api/employees/me", json={
        "phone": "+91-9998887770",
        "address": "Updated Address, Bengaluru",
        "profile_picture_url": "https://example.com/avatar.png"
    }, headers=headers)
    assert patch_res.status_code == 200
    assert patch_res.json()["phone"] == "+91-9998887770"
    assert patch_res.json()["profile_picture_url"] == "https://example.com/avatar.png"


def test_04b_employee_forbidden_fields_rejected(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.patch("/api/employees/me", json={
        "salary": 999999,
        "role": "ADMIN",
        "department": "Executive Board"
    }, headers=headers)
    assert res.status_code == 422


def test_04c_employee_dashboard_dynamic_metrics(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/employees/me/dashboard", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["full_name"] == "Rahul Verma"
    assert "widgets" in data
    widgets = data["widgets"]
    assert "attendance_percentage" in widgets
    assert "current_net_salary" in widgets
    assert "total_leaves_taken" in widgets
    assert "upcoming_holidays" in widgets

    res_alias = client.get("/api/employee/dashboard", headers=headers)
    assert res_alias.status_code == 200


def test_05_admin_employee_management(client):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    res = client.get("/api/admin/employees", headers=admin_headers)
    assert res.status_code == 200
    employees = res.json()
    assert len(employees) >= 2

    search_res = client.get("/api/admin/employees?search=Rahul", headers=admin_headers)
    assert search_res.status_code == 200
    assert len(search_res.json()) >= 1

    dept_res = client.get("/api/admin/employees?department=Engineering", headers=admin_headers)
    assert dept_res.status_code == 200

    emp_res = client.get("/api/admin/employees/2", headers=admin_headers)
    assert emp_res.status_code == 200
    assert emp_res.json()["email"] == "employee@dayflow.com"

    up_emp = client.put("/api/admin/employees/2", json={
        "designation": "Lead Engineer",
        "department": "Engineering"
    }, headers=admin_headers)
    assert up_emp.status_code == 200
    assert up_emp.json()["designation"] == "Lead Engineer"


def test_06_attendance_flow(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/attendance/me", headers=headers)
    assert res.status_code == 200
    records = res.json()
    assert len(records) >= 1

    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    admin_att = client.get("/api/admin/attendance", headers=admin_headers)
    assert admin_att.status_code == 200
    assert len(admin_att.json()) >= 1


def test_07_leave_flow(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/leaves/me", headers=headers)
    assert res.status_code == 200
    leaves = res.json()
    assert len(leaves) >= 1

    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    admin_leaves = client.get("/api/admin/leaves", headers=admin_headers)
    assert admin_leaves.status_code == 200
    all_leaves = admin_leaves.json()
    assert len(all_leaves) >= 1

    pending = next((l for l in all_leaves if l["status"] in ["Pending", "PENDING"]), None)
    if pending:
        dec_res = client.patch(
            f"/api/admin/leaves/{pending['id']}/decision",
            json={"status": "APPROVED", "admin_comment": "Approved in automated test"},
            headers=admin_headers
        )
        assert dec_res.status_code == 200
        assert dec_res.json()["status"] in ["Approved", "APPROVED"]


def test_08_payroll_flow(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/payroll/me", headers=headers)
    assert res.status_code == 200
    p = res.json()
    assert float(p["basic_salary"]) > 0

    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    up_res = client.put(
        "/api/admin/payroll/2",
        json={"basic_salary": 60000.00, "allowances": 15000.00, "deductions": 5000.00},
        headers=admin_headers
    )
    assert up_res.status_code == 200
    body = up_res.json()
    assert float(body["net_salary"]) == 70000.0


def test_09_public_registration(client):
    unique_email = f"candidate_{int(time.time())}@dayflow.com"
    reg_res = client.post("/api/auth/register", json={
        "full_name": "Test Candidate",
        "email": unique_email,
        "password": "Password@123"
    })
    assert reg_res.status_code == 201
    data = reg_res.json()
    assert data["email"] == unique_email
    assert data["role"] == "EMPLOYEE"
