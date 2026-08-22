# Dayflow HRMS Backend — Integration Handoff Note

**To:** Person 2 (Employee Module Owner) & Person 4 (Leave Module Owner)  
**From:** Person 1 (Backend Integration Lead)  
**Date:** August 22, 2026  
**Status:** Shared Backend Foundation Complete & Verified  
**Branch:** `feature/attendance-management`  
**Commit:** `b9989aa`

---

## 1. Final Backend Root Command & Setup

```bash
# 1. Install dependencies into virtual environment
pip install -r backend/requirements.txt

# 2. Configure environment (.env copied from .env.example)
cp backend/.env.example backend/.env

# 3. Run database migrations
cd backend
alembic upgrade head

# 4. Seed database with demo accounts
python scripts/seed.py

# 5. Start development server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

## 2. API Base URL & Health Check

- **Base URL:** `http://127.0.0.1:8000/api`
- **Swagger Docs:** `http://127.0.0.1:8000/docs`
- **ReDoc:** `http://127.0.0.1:8000/redoc`
- **Health Check:** `GET /api/health` → `{"status": "ok"}`

---

## 3. Database Configuration

- **Database:** PostgreSQL (`dayflow_hrms`)
- **Connection URL Format:** `postgresql://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:<DB_PORT>/<DB_NAME>`
- Configured via `pydantic-settings` in `app/core/config.py`.

---

## 4. Authentication & Authorization Header Format

All protected endpoints require a JWT Bearer token:

```text
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

- **Login Endpoint:** `POST /api/auth/login`
- **Token Type:** `bearer`
- **Token Expiry:** 60 minutes
- **Token Payload Claims:** `sub` (`user.id`), `role` (`ADMIN` | `EMPLOYEE`), `iat`, `exp`

### Available Demo Accounts

- **Admin Account:**
  - Email: `admin@dayflow.com`
  - Password: `Admin@12345`
  - Role: `ADMIN`
- **Employee Account:**
  - Email: `employee@dayflow.com`
  - Password: `Employee@12345`
  - Role: `EMPLOYEE`

---

## 5. Foreign Key & Identity Golden Rule

> [!IMPORTANT]
> **`employees.id` (INTEGER Primary Key) is the ONLY internal Employee foreign-key target.**
> 
> - All Leave (`leave_requests.employee_id`), Attendance (`attendance.employee_id`), and Payroll (`payroll.employee_id`) foreign keys reference `employees.id`.
> - Do NOT use `employee_code` (e.g. `EMP001`), `user_id`, or `email` as a relational foreign key.
> - `employee_code` is human-facing display text ONLY.

---

## 6. Model Architecture Reference

```text
users.id (PK)
    └── 1:1 ──> employees.user_id (FK)
                   ├── 1:N ──> attendance.employee_id (FK)
                   ├── 1:N ──> leave_requests.employee_id (FK)
                   └── 1:1 ──> payroll.employee_id (FK)
```

---

## 7. Exact API Endpoint Specifications

### Auth (`/api/auth`)
- `POST /api/auth/register`: Public registration (creates User + Employee + Payroll)
- `POST /api/auth/login`: Authenticate email/password -> returns JWT token + user summary
- `GET /api/auth/me`: Get current authenticated user profile

### Employee (`/api/employees` and `/api/admin/employees`)
- `GET /api/employees/me`: Authenticated employee self-profile
- `PATCH /api/employees/me`: Self-service update (`phone`, `address`, `profile_picture_url`)
- `GET /api/admin/employees`: Admin list employees (supports `search`, `department`, `is_active`, `page`, `page_size`)
- `POST /api/admin/employees`: Admin create new employee account & profile
- `GET /api/admin/employees/{employee_id}`: Admin get single employee by `employees.id`
- `PUT /api/admin/employees/{employee_id}`: Admin update employee details

### Attendance (`/api/attendance` and `/api/admin/attendance`)
- `POST /api/attendance/check-in`: Authenticated employee check-in today
- `POST /api/attendance/check-out`: Authenticated employee check-out today
- `GET /api/attendance/me`: Authenticated employee view own history
- `GET /api/admin/attendance`: Admin view all attendance records
- `GET /api/admin/attendance/{attendance_id}`: Admin view specific attendance record

### Leave (`/api/leaves` and `/api/admin/leaves`)
- `POST /api/leaves`: Authenticated employee submit leave request (`leave_type`: `PAID`|`SICK`|`UNPAID`)
- `GET /api/leaves/me`: Authenticated employee view own leave requests
- `GET /api/admin/leaves`: Admin view all leave requests (filterable by `status`, `employee_id`, `leave_type`)
- `PATCH /api/admin/leaves/{leave_id}/decision`: Admin approve or reject request (`status`: `APPROVED`|`REJECTED`)

### Payroll (`/api/payroll` and `/api/admin/payroll`)
- `GET /api/payroll/me`: Authenticated employee view own salary breakdown (read-only)
- `GET /api/admin/payroll`: Admin view all payroll records
- `GET /api/admin/payroll/{employee_id}`: Admin view single employee payroll
- `PUT /api/admin/payroll/{employee_id}`: Admin update salary structure (`basic_salary`, `allowances`, `deductions`). Backend automatically calculates `net_salary = basic_salary + allowances - deductions`.

---

## 8. Automated Integration Test Suite

Run the full integration test suite to verify end-to-end functionality:

```bash
cd backend
python -m unittest tests/test_integration.py
```

All 9 integration test scenarios pass cleanly.
