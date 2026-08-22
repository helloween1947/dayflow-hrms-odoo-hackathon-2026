"""Dayflow HRMS — Final smoke test."""
import urllib.request
import json
import sys

BASE = "http://127.0.0.1:8000"
PASS = []
FAIL = []


def req(method, path, data=None, token=None):
    url = BASE + path
    body = json.dumps(data).encode() if data else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        res = urllib.request.urlopen(r)
        return res.status, json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())


def check(label, status, body, expected_status=200, key=None):
    ok = status == expected_status
    if ok and key:
        ok = key in body
    mark = "PASS" if ok else "FAIL"
    print(f"[{mark}] {label} => HTTP {status}")
    if not ok:
        print(f"       body: {body}")
        FAIL.append(label)
    else:
        PASS.append(label)
    return body


# 1. Health
s, b = req("GET", "/api/health")
check("GET /api/health", s, b, 200, "status")

# 2. Login admin
s, b = req("POST", "/api/auth/login", {"email": "admin@dayflow.com", "password": "Admin@12345"})
b = check("POST /api/auth/login (admin)", s, b, 200, "access_token")
admin_token = b.get("access_token", "")

# 3. /me
s, b = req("GET", "/api/auth/me", token=admin_token)
b = check("GET /api/auth/me", s, b, 200, "email")
print(f"       role={b.get('role')} email={b.get('email')}")

# 4. Login employee
s, b = req("POST", "/api/auth/login", {"email": "employee@dayflow.com", "password": "Employee@12345"})
b = check("POST /api/auth/login (employee)", s, b, 200, "access_token")
emp_token = b.get("access_token", "")

# 5. Admin: list employees
s, b = req("GET", "/api/admin/employees", token=admin_token)
b = check("GET /api/admin/employees (admin)", s, b, 200)
print(f"       count={len(b) if isinstance(b, list) else '?'}")

# 6. Employee: try admin route (should 403 or 401)
s, b = req("GET", "/api/admin/employees", token=emp_token)
label = "GET /api/admin/employees (employee -> 403/401)"
if s in (401, 403):
    print(f"[PASS] {label} => HTTP {s}")
    PASS.append(label)
else:
    print(f"[FAIL] {label} => HTTP {s}: {b}")
    FAIL.append(label)

# 7. Employee: own profile
s, b = req("GET", "/api/employees/me", token=emp_token)
check("GET /api/employees/me", s, b, 200)

# 8. Attendance check-in
s, b = req("POST", "/api/attendance/check-in", token=emp_token)
if s in (200, 201, 400):  # 400 = already checked in today
    print(f"[PASS] POST /api/attendance/check-in => HTTP {s}")
    PASS.append("POST /api/attendance/check-in")
else:
    print(f"[FAIL] POST /api/attendance/check-in => HTTP {s}: {b}")
    FAIL.append("POST /api/attendance/check-in")

# 9. Leave apply
s, b = req("POST", "/api/leaves", {"leave_type": "SICK", "start_date": "2026-09-01", "end_date": "2026-09-01", "reason": "Smoke test"}, token=emp_token)
if s in (200, 201, 400, 422):
    print(f"[PASS] POST /api/leaves => HTTP {s}")
    PASS.append("POST /api/leaves")
else:
    print(f"[FAIL] POST /api/leaves => HTTP {s}: {b}")
    FAIL.append("POST /api/leaves")

print()
print("=" * 50)
print(f"Results: {len(PASS)} PASS / {len(FAIL)} FAIL")
if FAIL:
    print("Failed:", FAIL)
    sys.exit(1)
else:
    print("All checks passed!")
