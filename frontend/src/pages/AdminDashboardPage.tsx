import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { employeeApi } from '../api/employee';
import { attendanceApi } from '../api/attendance';
import { leaveApi } from '../api/leave';
import { Employee, LeaveResponse, AttendanceAnalytics } from '../types';
import { useToast } from '../components/ui/Toast';
import { Users, CalendarCheck, CalendarOff, ShieldCheck, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveResponse[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadAdminData = async () => {
    try {
      setIsLoading(true);
      const [empList, leaveList, attStats] = await Promise.all([
        employeeApi.getAdminEmployees({ page_size: 50 }),
        leaveApi.getAdminLeaves({ status: 'Pending' }),
        attendanceApi.getAdminAnalytics(),
      ]);

      setEmployees(empList);
      setPendingLeaves(leaveList);
      setAttendanceStats(attStats);
    } catch (err: any) {
      showToast(err.message || 'Failed to load admin dashboard data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  return (
    <Layout title="Admin Command Dashboard">
      <div className="space-y-8">
        {/* Admin Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 p-6 md:p-8 text-white shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/30">
                  HR Administrator Control
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Organization Operations Overview
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Manage employees, monitor attendance, process leave approvals, and review payroll.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link to="/admin/leaves">
                <Button variant="primary" className="bg-amber-600 hover:bg-amber-500 text-white font-semibold">
                  Review Leave Requests ({pendingLeaves.length})
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Top KPI Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-28" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Employees"
              value={employees.length}
              subtitle="Registered workforce"
              icon={<Users className="w-6 h-6" />}
              iconBgColor="bg-indigo-100 text-indigo-700"
            />
            <StatCard
              title="Today's Present Rate"
              value={`${attendanceStats?.attendance_percentage || 0}%`}
              subtitle={`${attendanceStats?.present || 0} present today`}
              icon={<CalendarCheck className="w-6 h-6" />}
              iconBgColor="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="Pending Leave Requests"
              value={pendingLeaves.length}
              subtitle="Awaiting decision"
              icon={<CalendarOff className="w-6 h-6" />}
              iconBgColor="bg-amber-100 text-amber-700"
            />
            <StatCard
              title="Active Staff"
              value={employees.filter((e) => e.is_active).length}
              subtitle="Active accounts"
              icon={<CheckCircle2 className="w-6 h-6" />}
              iconBgColor="bg-sky-100 text-sky-700"
            />
          </div>
        )}

        {/* Dashboard Panels Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Leave Approvals Widget */}
          <Card
            title="Pending Leave Applications"
            description="Requires HR decision"
            action={
              <Link to="/admin/leaves" className="text-xs font-semibold text-amber-600 hover:underline">
                View All →
              </Link>
            }
          >
            {pendingLeaves.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs font-medium">
                🎉 No pending leave applications requiring decision.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingLeaves.slice(0, 4).map((l) => (
                  <div key={l.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">Employee #{l.employee_id}</span>
                        <Badge variant="warning" size="sm">{l.leave_type}</Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {l.start_date} to {l.end_date} • {l.reason || 'No reason provided'}
                      </p>
                    </div>
                    <Link to="/admin/leaves">
                      <Button variant="outline" size="sm" className="text-xs">
                        Review
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Employees Widget */}
          <Card
            title="Recent Employees Directory"
            description="Active staff members"
            action={
              <Link to="/admin/employees" className="text-xs font-semibold text-indigo-600 hover:underline">
                Manage Directory →
              </Link>
            }
          >
            <div className="space-y-3">
              {employees.slice(0, 4).map((emp) => (
                <div key={emp.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                      {emp.full_name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{emp.full_name}</p>
                      <p className="text-[10px] text-slate-500">{emp.designation} • {emp.department}</p>
                    </div>
                  </div>
                  <Badge variant={emp.is_active ? 'success' : 'neutral'} size="sm">
                    {emp.employee_code}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
};
