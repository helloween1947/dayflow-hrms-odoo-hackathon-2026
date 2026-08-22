import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { employeeApi } from '../api/employee';
import { leaveApi } from '../api/leave';
import { attendanceApi } from '../api/attendance';
import { payrollApi } from '../api/payroll';
import { Employee, LeaveResponse, AttendanceRecord, Payroll } from '../types';
import { useToast } from '../components/ui/Toast';
import { ArrowLeft, CheckCircle2, User, Building, Briefcase, Calendar, Wallet, AlertCircle } from 'lucide-react';

export const AdminEmployeeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const employeeId = parseInt(id || '0', 10);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [leaves, setLeaves] = useState<LeaveResponse[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [payroll, setPayroll] = useState<Payroll | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [dateOfJoining, setDateOfJoining] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadAllDetails = async () => {
    if (!employeeId) return;
    try {
      setIsLoading(true);
      const [empData, leaveData, attData, payrollData] = await Promise.all([
        employeeApi.getEmployeeAdmin(employeeId),
        leaveApi.getAdminLeaves({ employee_id: employeeId }),
        attendanceApi.getAdminAttendance({ employee_id: employeeId }),
        payrollApi.getAdminPayrollEmployee(employeeId).catch(() => null),
      ]);

      setEmployee(empData);
      setLeaves(leaveData);
      setAttendance(attData);
      setPayroll(payrollData);

      // Populate form
      setFullName(empData.full_name);
      setEmail(empData.email);
      setDepartment(empData.department);
      setDesignation(empData.designation);
      setPhone(empData.phone || '');
      setAddress(empData.address || '');
      setDateOfJoining(empData.date_of_joining || '');
      setIsActive(empData.is_active);
    } catch (err: any) {
      showToast(err.message || 'Failed to load employee details', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllDetails();
  }, [employeeId]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const updated = await employeeApi.updateEmployeeAdmin(employeeId, {
        full_name: fullName,
        email,
        department,
        designation,
        phone,
        address,
        date_of_joining: dateOfJoining || undefined,
        is_active: isActive,
      });

      setEmployee(updated);
      showToast('Employee updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update employee', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Layout title="Employee Details">
        <div className="space-y-6">
          <Skeleton className="h-12 w-32" />
          <Skeleton className="h-44" />
          <Skeleton className="h-96" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Employee Details — ${employee?.employee_code}`}>
      <div className="space-y-6 max-w-5xl mx-auto">
        <Link to="/admin/employees" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" />
          Back to Staff Directory
        </Link>

        {/* Top Header Card */}
        <Card className="p-8 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="w-20 h-20 rounded-full bg-indigo-600 flex items-center justify-center text-3xl font-extrabold text-white border-4 border-indigo-500/40 shadow-xl">
              {employee?.full_name.charAt(0)}
            </div>

            <div className="space-y-1 text-center sm:text-left flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{employee?.full_name}</h1>
                <Badge variant={employee?.is_active ? 'success' : 'neutral'} size="sm">
                  {employee?.is_active ? 'ACTIVE' : 'INACTIVE'}
                </Badge>
              </div>
              <p className="text-sm text-slate-300 font-medium">{employee?.designation} • {employee?.department}</p>
              <p className="text-xs text-slate-400">Code: {employee?.employee_code} • Email: {employee?.email}</p>
            </div>
          </div>
        </Card>

        {/* Summary Badges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4 text-center">
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Attendance Logs</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{attendance.length} days</p>
          </Card>

          <Card className="p-4 text-center">
            <p className="text-xs font-semibold text-slate-500 uppercase">Leave Applications</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{leaves.length} requests</p>
          </Card>

          <Card className="p-4 text-center">
            <p className="text-xs font-semibold text-slate-500 uppercase">Current Monthly Net Salary</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              ${payroll?.net_salary || 0}
            </p>
          </Card>
        </div>

        {/* Edit Form Card */}
        <Card title="Edit Employee Profile" description="Update employee organizational data">
          <form onSubmit={handleUpdate} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />

              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="Sales">Sales</option>
                  <option value="Finance">Finance</option>
                  <option value="General">General</option>
                </select>
              </div>

              <Input
                label="Designation"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                required
              />

              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />

              <Input
                label="Date of Joining"
                type="date"
                value={dateOfJoining}
                onChange={(e) => setDateOfJoining(e.target.value)}
              />

              <Input
                label="Home Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="sm:col-span-2"
              />

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Employment Active Status
                </label>
                <select
                  value={String(isActive)}
                  onChange={(e) => setIsActive(e.target.value === 'true')}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="true">Active Employee</option>
                  <option value="false">Inactive / Deactivated</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => navigate('/admin/employees')} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSaving} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                Save Employee Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Layout>
  );
};
