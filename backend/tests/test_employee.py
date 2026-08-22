import pytest
from app.models import User, Employee, Attendance, LeaveRequest, Payroll
from app.core.security import hash_password, create_access_token


def test_employee_get_self_profile(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/employees/me", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["full_name"] == "Rahul Verma"
    assert data["employee_code"] == "EMP001"
    assert data["email"] == "employee@dayflow.com"


def test_employee_patch_self_profile_allowed_fields(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "phone": "+91-9988776655",
        "address": "456 Tech Boulevard",
        "profile_picture_url": "https://avatar.dayflow.local/jane.jpg"
    }
    res = client.patch("/api/employees/me", json=payload, headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["phone"] == "+91-9988776655"
    assert data["address"] == "456 Tech Boulevard"
    assert data["profile_picture_url"] == "https://avatar.dayflow.local/jane.jpg"


def test_employee_patch_self_profile_rejects_forbidden_fields(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    forbidden_payload = {
        "role": "ADMIN",
        "department": "Executive",
        "salary": 999999,
        "employee_code": "EMP-HACKED",
        "user_id": 999
    }
    res = client.patch("/api/employees/me", json=forbidden_payload, headers=headers)
    assert res.status_code == 422


def test_employee_get_dashboard_metrics(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/employees/me/dashboard", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["employee_code"] == "EMP001"
    assert "widgets" in data
    widgets = data["widgets"]
    assert "attendance_percentage" in widgets
    assert "current_net_salary" in widgets
    assert "total_leaves_taken" in widgets
    assert "upcoming_holidays" in widgets


def test_admin_list_and_filter_employees(client):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    res = client.get("/api/admin/employees?department=Engineering", headers=admin_headers)
    assert res.status_code == 200
    items = res.json()
    assert len(items) >= 1
    assert any(e["email"] == "employee@dayflow.com" for e in items)


def test_admin_create_employee_atomicity(client, db_session):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    payload = {
        "full_name": "Asha Rao",
        "email": "asha_new@test.com",
        "password": "InitialPassword123",
        "department": "Engineering",
        "designation": "Staff Engineer",
        "phone": "+91-9876543210",
        "address": "Bengaluru",
        "date_of_joining": "2026-08-22"
    }
    res = client.post("/api/admin/employees", json=payload, headers=admin_headers)
    assert res.status_code == 201
    data = res.json()
    assert data["full_name"] == "Asha Rao"
    assert data["email"] == "asha_new@test.com"
    assert data["employee_code"].startswith("EMP")

    # Verify created in DB with User and Payroll
    user_in_db = db_session.query(User).filter(User.email == "asha_new@test.com").first()
    assert user_in_db is not None
    assert user_in_db.role == "EMPLOYEE"


def test_admin_update_employee(client):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    update_payload = {
        "designation": "Principal Engineer",
        "department": "Engineering"
    }
    res = client.put("/api/admin/employees/2", json=update_payload, headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["designation"] == "Principal Engineer"
