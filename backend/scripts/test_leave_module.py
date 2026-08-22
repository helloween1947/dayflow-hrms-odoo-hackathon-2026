"""
Dayflow HRMS — Comprehensive Leave Module Test Suite
Tests all 14 scenarios specified in Person 4 specification.
"""
import urllib.request
import json
import sys
import random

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


def assert_test(num, name, status, body, expected_status, key=None):
    ok = (status == expected_status)
    if ok and key:
        ok = key in body
    mark = "PASS" if ok else "FAIL"
    print(f"[{mark}] Test {num}: {name} => HTTP {status}")
    if not ok:
        print(f"       Expected HTTP {expected_status}, got {status}")
        print(f"       Response body: {body}")
        FAIL.append(f"Test {num}: {name}")
    else:
        PASS.append(f"Test {num}: {name}")
    return body


print("=" * 60)
print("DAYFLOW HRMS - LEAVE MODULE COMPREHENSIVE TEST SUITE")
print("=" * 60)

# Fetch valid employee ID
s, b = req("POST", "/api/auth/login", {"email": "admin@dayflow.com", "password": "Admin@12345"})
admin_token = b.get("access_token")

s, b = req("GET", "/api/admin/employees", token=admin_token)
valid_emp_id = b[0]["id"] if isinstance(b, list) and len(b) > 0 else 1
print(f"Using valid employee_id: {valid_emp_id}\n")

r_day = random.randint(1000, 9000)

# 1. POST /leaves (Paid Leave)
m1 = random.randint(1, 9)
payload1 = {
    "employee_id": valid_emp_id,
    "leave_type": "Paid Leave",
    "start_date": f"2027-0{m1}-01",
    "end_date": f"2027-0{m1}-02",
    "reason": f"Vacation {r_day}"
}
s, b = req("POST", "/api/leaves", payload1)
if s == 400 and "overlapping" in str(b):
    payload1["start_date"] = f"2027-0{m1}-10"
    payload1["end_date"] = f"2027-0{m1}-11"
    s, b = req("POST", "/api/leaves", payload1)

b1 = assert_test(1, "POST /leaves (Paid Leave)", s, b, 201, "leave_id")
leave_id_1 = b1.get("leave_id") or b1.get("id")

# 2. POST /leaves (Sick Leave)
m2 = random.randint(1, 9)
payload2 = {
    "employee_id": valid_emp_id,
    "leave_type": "Sick Leave",
    "start_date": f"2028-0{m2}-01",
    "end_date": f"2028-0{m2}-02",
    "reason": f"Doctor {r_day}"
}
s, b = req("POST", "/api/leaves", payload2)
if s == 400 and "overlapping" in str(b):
    payload2["start_date"] = f"2028-0{m2}-15"
    payload2["end_date"] = f"2028-0{m2}-16"
    s, b = req("POST", "/api/leaves", payload2)

b2 = assert_test(2, "POST /leaves (Sick Leave)", s, b, 201, "leave_id")
leave_id_2 = b2.get("leave_id") or b2.get("id")

# 3. POST /leaves (Unpaid Leave)
m3 = random.randint(1, 9)
payload3 = {
    "employee_id": valid_emp_id,
    "leave_type": "Unpaid Leave",
    "start_date": f"2029-0{m3}-01",
    "end_date": f"2029-0{m3}-02",
    "reason": f"Personal {r_day}"
}
s, b = req("POST", "/api/leaves", payload3)
if s == 400 and "overlapping" in str(b):
    payload3["start_date"] = f"2029-0{m3}-20"
    payload3["end_date"] = f"2029-0{m3}-21"
    s, b = req("POST", "/api/leaves", payload3)

b3 = assert_test(3, "POST /leaves (Unpaid Leave)", s, b, 201, "leave_id")
leave_id_3 = b3.get("leave_id") or b3.get("id")


# 4. GET /leaves
s, b = req("GET", "/api/leaves")
assert_test(4, "GET /leaves", s, b, 200)

# 5. GET /leaves/{leave_id}
s, b = req("GET", f"/api/leaves/{leave_id_1}")
assert_test(5, f"GET /leaves/{leave_id_1}", s, b, 200, "id")

# 6. GET /employees/{employee_id}/leaves
s, b = req("GET", f"/api/employees/{valid_emp_id}/leaves")
assert_test(6, f"GET /employees/{valid_emp_id}/leaves", s, b, 200)

# 7. PUT /leaves/{leave_id}/status (Approved)
s, b = req("PUT", f"/api/leaves/{leave_id_1}/status?status=Approved&remarks=Approved+by+HR")
b7 = assert_test(7, f"PUT /leaves/{leave_id_1}/status (Approved)", s, b, 200)
if b7.get("status") in ["Approved", "APPROVED"]:
    print("       -> Status correctly updated to Approved")

# 8. PUT /leaves/{leave_id}/status (Rejected)
s, b = req("PUT", f"/api/leaves/{leave_id_2}/status?status=Rejected&remarks=Insufficient+leave+balance")
b8 = assert_test(8, f"PUT /leaves/{leave_id_2}/status (Rejected)", s, b, 200)
if b8.get("status") in ["Rejected", "REJECTED"]:
    print("       -> Status correctly updated to Rejected")

# 9. Invalid employee_id (404)
payload_bad_emp = {
    "employee_id": 999999,
    "leave_type": "Paid Leave",
    "start_date": "2027-11-01",
    "end_date": "2027-11-02"
}
s, b = req("POST", "/api/leaves", payload_bad_emp)
assert_test(9, "POST /leaves (Invalid employee_id)", s, b, 404)

# 10. Invalid leave type (400 or 422)
payload_bad_type = {
    "employee_id": valid_emp_id,
    "leave_type": "Maternity Leave",
    "start_date": "2027-11-01",
    "end_date": "2027-11-02"
}
s, b = req("POST", "/api/leaves", payload_bad_type)
if s in [400, 422]:
    print(f"[PASS] Test 10: POST /leaves (Invalid leave_type) => HTTP {s}")
    PASS.append("Test 10: POST /leaves (Invalid leave_type)")
else:
    assert_test(10, "POST /leaves (Invalid leave_type)", s, b, 400)

# 11. Invalid status (400 - setting Pending or unknown status via PUT status endpoint)
s, b = req("PUT", f"/api/leaves/{leave_id_3}/status?status=Pending")
if s in [400, 422]:
    print(f"[PASS] Test 11: PUT /leaves/{{leave_id}}/status (Invalid status 'Pending') => HTTP {s}")
    PASS.append("Test 11: PUT /leaves/{leave_id}/status (Invalid status 'Pending')")
else:
    assert_test(11, "PUT /leaves/{leave_id}/status (Invalid status 'Pending')", s, b, 400)

# 12. Invalid date range (start_date > end_date) (400)
payload_bad_dates = {
    "employee_id": valid_emp_id,
    "leave_type": "Paid Leave",
    "start_date": "2027-12-10",
    "end_date": "2027-12-01"
}
s, b = req("POST", "/api/leaves", payload_bad_dates)
assert_test(12, "POST /leaves (Invalid date range start_date > end_date)", s, b, 400)

# 13. Nonexistent leave_id (404)
s, b = req("GET", "/api/leaves/999999")
assert_test(13, "GET /leaves/999999 (Nonexistent leave_id)", s, b, 404)

# 14. Verify remarks
s, b = req("GET", f"/api/leaves/{leave_id_1}")
remarks_val = b.get("remarks") or b.get("admin_comment")
if remarks_val == "Approved by HR":
    print("[PASS] Test 14: Verify remarks => Remarks matched expected: 'Approved by HR'")
    PASS.append("Test 14: Verify remarks")
else:
    print(f"[FAIL] Test 14: Verify remarks => Got '{remarks_val}', expected 'Approved by HR'")
    FAIL.append("Test 14: Verify remarks")

print("\n" + "=" * 60)
print(f"SUMMARY: {len(PASS)} PASSED / {len(FAIL)} FAILED")
print("=" * 60)

if FAIL:
    sys.exit(1)
else:
    print("ALL 14 LEAVE MANAGEMENT TESTS PASSED SUCCESSFULLY!")
