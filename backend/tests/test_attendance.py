import pytest
from datetime import date, timedelta


def test_01_employee_check_in(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post("/api/attendance/check-in", headers=headers)
    assert res.status_code in [201, 200, 400]
    if res.status_code in [201, 200]:
        data = res.json()
        assert data["status"] == "PRESENT"
        assert data["check_in"] is not None


def test_02_duplicate_check_in_rejected(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post("/api/attendance/check-in", headers=headers)
    assert res.status_code == 400
    assert "already checked in" in res.json()["detail"].lower()


def test_03_employee_check_out(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post("/api/attendance/check-out", headers=headers)
    assert res.status_code in [200, 400]
    if res.status_code == 200:
        data = res.json()
        assert data["check_out"] is not None


def test_04_duplicate_check_out_rejected(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post("/api/attendance/check-out", headers=headers)
    assert res.status_code == 400
    assert "already checked out" in res.json()["detail"].lower()


def test_05_employee_view_own_attendance(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/attendance/me", headers=headers)
    assert res.status_code == 200
    records = res.json()
    assert isinstance(records, list)
    assert len(records) >= 1


def test_06_employee_isolation(client):
    # Register candidate
    client.post("/api/auth/register", json={
        "full_name": "Test Isolated User",
        "email": "isolated_att@dayflow.com",
        "password": "Password@123"
    })
    login = client.post("/api/auth/login", json={
        "email": "isolated_att@dayflow.com",
        "password": "Password@123"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Isolated employee should have 0 attendance records initially
    res = client.get("/api/attendance/me", headers=headers)
    assert res.status_code == 200
    assert len(res.json()) == 0


def test_07_admin_view_attendance(client):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/admin/attendance", headers=headers)
    assert res.status_code == 200
    records = res.json()
    assert len(records) >= 1


def test_08_date_and_status_filters(client):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    today = date.today()
    res = client.get(f"/api/admin/attendance?status=PRESENT&start_date={today - timedelta(days=30)}&end_date={today}", headers=headers)
    assert res.status_code == 200
    assert isinstance(res.json(), list)


def test_09_attendance_analytics(client):
    login = client.post("/api/auth/login", json={
        "email": "employee@dayflow.com",
        "password": "Employee@12345"
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/attendance/analytics", headers=headers)
    assert res.status_code == 200
    metrics = res.json()
    assert "total_records" in metrics
    assert "present" in metrics
    assert "attendance_percentage" in metrics
    assert isinstance(metrics["attendance_percentage"], float)


def test_10_admin_attendance_analytics(client):
    admin_login = client.post("/api/auth/login", json={
        "email": "admin@dayflow.com",
        "password": "Admin@12345"
    })
    token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/admin/attendance/analytics", headers=headers)
    assert res.status_code == 200
    metrics = res.json()
    assert "total_records" in metrics
    assert "attendance_percentage" in metrics
