# Dayflow HRMS — Odoo Hackathon 2026 🚀

> **A Modern, Unified B2B Human Resource Management System for Employee Onboarding, Attendance Tracking, Leave Workflows, and Payroll Transparency.**

---

## 🌟 Project Importance & Problem Statement

Modern small-to-medium businesses (SMBs) and enterprise teams frequently suffer from **fragmented HR workflows**. Organizations relying on spreadsheets, paper forms, or disconnected point solutions face critical operational bottlenecks:

1. **Opaque & Manual Attendance Tracking**: Employees lack immediate daily status visibility, while HR teams struggle to reconcile physical check-in logs and calculate accurate attendance ratios.
2. **Slow Leave Approval Bottlenecks**: Overlapping leave requests, lack of date-range validation, and unrecorded manager comments cause scheduling conflicts and employee frustration.
3. **Payroll Opacity**: Employees often lack clarity on how basic salary, allowances, and deductions translate into their monthly take-home pay.
4. **Security & Data Integrity Risks**: Disconnected systems risk data duplication, broken relational keys, and unauthorized self-service profile edits.

### 💡 Our Solution: Dayflow HRMS

**Dayflow HRMS** delivers an end-to-end, production-grade HR software platform designed for modern workforce management:

- **Single Source of Truth**: A robust PostgreSQL database with strict relational integrity guarantees (`users.id` → `employees.user_id` → `attendance`, `leave_requests`, `payroll`).
- **Employee Self-Service Desk**: Daily 1-click Check-In/Check-Out, live attendance analytics, intelligent leave application with overlap prevention, and itemized take-home pay transparency.
- **HR Admin Command Center**: A centralized directory for staff management, organization-wide attendance analytics, instant Leave Decision desk with custom comments, and salary structure adjustments.
- **Enterprise Security**: Role-based access control (RBAC), JWT Bearer authentication, and bcrypt password hashing.

---

## 🏛️ System Architecture

```text
               +-------------------------------------------------------+
               |             React 19 + TypeScript + Vite              |
               |             Tailwind CSS v4 + Lucide Icons            |
               +-------------------------------------------------------+
                                           |
                                  REST API + JWT Bearer
                                           |
               +-------------------------------------------------------+
               |                 FastAPI (Python 3.12+)                |
               |          Router Modules: Auth, Employee,              |
               |             Attendance, Leave, Payroll                |
               +-------------------------------------------------------+
                                           |
                                 SQLAlchemy 2.0 ORM
                                           |
               +-------------------------------------------------------+
               |              PostgreSQL (dayflow_hrms)                |
               |          Alembic Transactional DDL Migrations         |
               +-------------------------------------------------------+
```

### Relational Entity Graph

```text
users.id (PK)
   └── employees.user_id (FK)
          └── employees.id (PK)
                 ├── attendance.employee_id      [UNIQUE(employee_id, attendance_date)]
                 ├── leave_requests.employee_id  [Foreign Key]
                 └── payroll.employee_id         [UNIQUE(employee_id)]
```

---

## ✨ Key Features & Functional Modules

### 👤 1. Authentication & Security Module
- **Public Registration & Login**: Creates User, Employee profile, and Payroll records atomically.
- **JWT Authorization**: Enforces strict `ADMIN` vs. `EMPLOYEE` permissions across protected API routes.
- **Session Protection**: Automatic token expiration interceptors and HTTP 401/403 handling.

### 💼 2. Employee Profile & Self-Service
- **Dashboard Overview**: Displays real-time attendance percentage, pending leaves, net salary, and company holidays.
- **Self-Service Edits**: Allows employees to update contact information (`phone`, `address`, `profile_picture_url`) while locking core system fields (`email`, `department`, `designation`).
- **HR Directory (Admin)**: Full staff search by name/email/code, department filters, and employee creation/deactivation.

### ⏱️ 3. Attendance Management Module
- **1-Click Daily Punch**: Check-In and Check-Out with UTC timestamps.
- **Duplicate Protection**: Database-level `UNIQUE(employee_id, attendance_date)` constraint prevents double check-ins.
- **Analytics Metrics**: Real-time ratio calculations (`total_records`, `present`, `absent`, `half_day`, `leave`, `attendance_percentage`).
- **History Logs**: Interactive attendance tables with date-range filters.

### 🌴 4. Leave Management Module
- **Leave Application**: Supports `Paid Leave`, `Sick Leave`, and `Unpaid Leave`.
- **Date Range Validation**: Ensures `start_date <= end_date` and blocks overlapping active requests.
- **Admin Approval Desk**: HR Managers can approve or reject pending leave requests with custom justification comments (`PATCH /api/admin/leaves/{id}/decision`).

### 💰 5. Payroll & Compensation Module
- **Take-Home Pay Formula**: Automatically calculates `net_salary = basic_salary + allowances - deductions`.
- **Itemized Breakdown**: Detailed breakdown of monthly base pay, bonuses, and tax deductions for employees.
- **Salary Adjustments (Admin)**: Interactive modal for HR Admins to adjust salary components.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, React Router v7, Tailwind CSS v4, Lucide Icons |
| **Backend** | FastAPI, Python 3.12+, Pydantic v2, Uvicorn |
| **Database** | PostgreSQL 15+, SQLAlchemy 2.0 ORM, Alembic DDL |
| **Authentication** | JWT (python-jose), Passlib (bcrypt) |
| **Testing** | Pytest, FastAPI TestClient, Custom Shell/Python Smoke Suites |

---

## 🔑 Quick Demo Login Credentials

The application includes one-click demo login credentials on the sign-in screen:

| Role | Email | Password | Access Scope |
|---|---|---|---|
| **HR Admin** | `admin@dayflow.com` | `Admin@12345` | Full HR Admin Command Center & Employee Portal |
| **Employee** | `employee@dayflow.com` | `Employee@12345` | Employee Self-Service Desk |

---

## 🚀 Getting Started

### 1. Database Setup (PostgreSQL)
Ensure PostgreSQL is running locally and create the target database:
```sql
CREATE DATABASE dayflow_hrms;
CREATE USER dayflow WITH PASSWORD 'dayflow123';
GRANT ALL PRIVILEGES ON DATABASE dayflow_hrms TO dayflow;
```

### 2. Backend Setup & Server Execution
```bash
cd backend

# Create & activate Python virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run Alembic Database Migrations
alembic upgrade head

# Seed Development Data (Creates Demo Admin, Employee, Attendance, Leaves, Payroll)
python scripts/seed.py

# Start FastAPI Uvicorn Development Server
python -m uvicorn app.main:app --reload --port 8000
```
- **FastAPI OpenAPI Swagger Documentation**: `http://127.0.0.1:8000/docs`
- **Health Check Endpoint**: `http://127.0.0.1:8000/api/health`

### 3. Frontend Setup & Build
```bash
cd frontend

# Install Node dependencies
npm install

# Start Vite Development Server
npm run dev
```
Open **`http://localhost:3000`** in your browser.

To build the production bundle:
```bash
npm run build
```

---

## 🧪 Testing & Verification

Run the full automated test suite:
```bash
cd backend
python -m pytest -q
python scripts/smoke_test.py
python scripts/test_leave_module.py
```

---

## 🌐 API Route Summary

```text
AUTH:
  POST  /api/auth/register          - Register new user + employee + payroll
  POST  /api/auth/login             - Authenticate user and receive JWT
  GET   /api/auth/me                - Current user profile summary

EMPLOYEE:
  GET   /api/employees/me           - Authenticated employee profile
  PATCH /api/employees/me           - Update self-service contact fields
  GET   /api/employees/me/dashboard - Dynamic employee dashboard metrics
  GET   /api/admin/employees        - List/search/filter employees (Admin)
  POST  /api/admin/employees        - Create new employee account (Admin)
  GET   /api/admin/employees/{id}   - Single employee details (Admin)
  PUT   /api/admin/employees/{id}   - Update employee record (Admin)

ATTENDANCE:
  POST  /api/attendance/check-in    - Daily check-in
  POST  /api/attendance/check-out   - Daily check-out
  GET   /api/attendance/me          - Attendance history
  GET   /api/attendance/analytics   - Personal attendance stats
  GET   /api/admin/attendance       - Organization attendance logs (Admin)
  GET   /api/admin/attendance/analytics - Admin attendance analytics (Admin)

LEAVE:
  POST  /api/leaves                 - Apply for leave
  GET   /api/leaves/me              - Leave history
  GET   /api/admin/leaves           - All leave requests (Admin)
  PATCH /api/admin/leaves/{id}/decision - Approve or reject leave request (Admin)

PAYROLL:
  GET   /api/payroll/me             - View itemized take-home pay
  GET   /api/admin/payroll          - List all employee payrolls (Admin)
  PUT   /api/admin/payroll/{id}     - Update employee salary structure (Admin)
```

---

## 📝 License & Hackathon Credit

Built for the **Odoo Hackathon 2026** by the Dayflow Engineering Team.
