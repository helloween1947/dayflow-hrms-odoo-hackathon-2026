// Authentication & User Types
export type UserRole = 'ADMIN' | 'EMPLOYEE';

export interface User {
  id: number;
  role: UserRole;
  employee_id?: number | null;
  full_name: string;
  email: string;
}

export interface CurrentUserResponse {
  id: number;
  role: UserRole;
  employee_id?: number | null;
  full_name: string;
  email: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: CurrentUserResponse;
}

export interface UserRegisterRequest {
  full_name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface UserLoginRequest {
  email: string;
  password: string;
}

// Employee Types
export interface Employee {
  id: number;
  user_id: number;
  employee_code: string;
  full_name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  department: string;
  designation: string;
  date_of_joining?: string | null;
  profile_picture_url?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmployeeSelfUpdate {
  phone?: string;
  address?: string;
  profile_picture_url?: string;
}

export interface EmployeeCreate {
  full_name: string;
  email: string;
  password: string;
  department: string;
  designation: string;
  phone?: string;
  address?: string;
  date_of_joining?: string;
}

export interface EmployeeUpdate {
  full_name?: string;
  email?: string;
  department?: string;
  designation?: string;
  phone?: string;
  address?: string;
  date_of_joining?: string;
  profile_picture_url?: string;
  is_active?: boolean;
}

export interface Holiday {
  name: string;
  date: string;
}

export interface DashboardWidgets {
  total_leaves_taken: number;
  pending_leaves: number;
  attendance_percentage: number;
  current_net_salary: number;
  upcoming_holidays: Holiday[];
}

export interface EmployeeDashboardResponse {
  employee_id: number;
  employee_code: string;
  full_name: string;
  designation: string;
  department: string;
  widgets: DashboardWidgets;
}

// Attendance Types
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE';

export interface AttendanceRecord {
  id: number;
  employee_id: number;
  attendance_date: string;
  check_in?: string | null;
  check_out?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceAnalytics {
  total_records: number;
  present: number;
  absent: number;
  half_day: number;
  leave: number;
  attendance_percentage: number;
}

// Leave Types
export type LeaveType = 'Paid Leave' | 'Sick Leave' | 'Unpaid Leave' | 'PAID' | 'SICK' | 'UNPAID';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveCreate {
  employee_id?: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason?: string;
}

export interface LeaveResponse {
  id: number;
  employee_id: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason?: string | null;
  status: string;
  remarks?: string | null;
  admin_comment?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface LeaveDecision {
  status: 'APPROVED' | 'REJECTED' | 'Approved' | 'Rejected';
  admin_comment?: string;
}

// Payroll Types
export interface Payroll {
  id: number;
  employee_id: number;
  basic_salary: number;
  allowances: number;
  deductions: number;
  net_salary: number;
  updated_at: string;
}

export interface PayrollUpdate {
  basic_salary: number;
  allowances: number;
  deductions: number;
}

// API Error Response
export interface ApiErrorResponse {
  detail: string | { msg: string; loc: (string | number)[] }[];
}
