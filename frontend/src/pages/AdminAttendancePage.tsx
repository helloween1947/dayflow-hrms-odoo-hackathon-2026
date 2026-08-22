import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { attendanceApi } from '../api/attendance';
import { employeeApi } from '../api/employee';
import { AttendanceRecord, AttendanceAnalytics, Employee } from '../types';
import { useToast } from '../components/ui/Toast';
import { CalendarCheck, Filter, UserCheck, UserX, Clock, Calendar } from 'lucide-react';

export const AdminAttendancePage: React.FC = () => {
  const { showToast } = useToast();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<AttendanceAnalytics | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const empIdNum = selectedEmployeeId ? parseInt(selectedEmployeeId, 10) : undefined;

      const [list, stats, empList] = await Promise.all([
        attendanceApi.getAdminAttendance({
          employee_id: empIdNum,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          status: statusFilter || undefined,
        }),
        attendanceApi.getAdminAnalytics({
          employee_id: empIdNum,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
        }),
        employeeApi.getAdminEmployees({ page_size: 100 }),
      ]);

      setRecords(list);
      setAnalytics(stats);
      setEmployees(empList);
    } catch (err: any) {
      showToast(err.message || 'Failed to load admin attendance data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedEmployeeId, startDate, endDate, statusFilter]);

  const getEmployeeName = (empId: number) => {
    const found = employees.find((e) => e.id === empId);
    return found ? `${found.full_name} (${found.employee_code})` : `Employee #${empId}`;
  };

  const getStatusBadge = (status: string) => {
    const st = status.toUpperCase();
    if (st.includes('PRESENT')) return <Badge variant="success">PRESENT</Badge>;
    if (st.includes('ABSENT')) return <Badge variant="danger">ABSENT</Badge>;
    if (st.includes('HALF')) return <Badge variant="warning">HALF DAY</Badge>;
    if (st.includes('LEAVE')) return <Badge variant="info">LEAVE</Badge>;
    return <Badge variant="neutral">{status}</Badge>;
  };

  return (
    <Layout title="Organization Attendance Management">
      <div className="space-y-6">
        {/* Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30 mb-2">
            Admin Attendance Monitor
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Staff Attendance & Logs</h1>
          <p className="text-xs text-slate-300 mt-0.5">Track daily check-in times, attendance ratios, and employee history</p>
        </div>

        {/* Analytics Grid */}
        {analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Attendance Rate"
              value={`${analytics.attendance_percentage}%`}
              subtitle="Organization ratio"
              icon={<UserCheck className="w-5 h-5" />}
              iconBgColor="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="Total Present"
              value={analytics.present}
              subtitle="Present records"
              icon={<CalendarCheck className="w-5 h-5" />}
              iconBgColor="bg-indigo-100 text-indigo-700"
            />
            <StatCard
              title="Total Absences"
              value={analytics.absent}
              subtitle="Absent records"
              icon={<UserX className="w-5 h-5" />}
              iconBgColor="bg-rose-100 text-rose-700"
            />
            <StatCard
              title="Total Logs"
              value={analytics.total_records}
              subtitle="Records count"
              icon={<Calendar className="w-5 h-5" />}
              iconBgColor="bg-sky-100 text-sky-700"
            />
          </div>
        )}

        {/* Attendance Records Table */}
        <Card title="Attendance Logs">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pb-6 mb-6 border-b border-slate-100">
            <div className="space-y-1">
              <label className="block text-[10px] font-semibold uppercase text-slate-500">Filter Employee</label>
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="">All Employees</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.full_name} ({e.employee_code})
                  </option>
                ))}
              </select>
            </div>

            <Input
              type="date"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <Input
              type="date"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />

            <div className="space-y-1">
              <label className="block text-[10px] font-semibold uppercase text-slate-500">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="">All Statuses</option>
                <option value="PRESENT">PRESENT</option>
                <option value="ABSENT">ABSENT</option>
                <option value="HALF_DAY">HALF DAY</option>
                <option value="LEAVE">LEAVE</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-12 w-full" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="w-10 h-10 text-slate-400" />}
              title="No attendance records found"
              description="No attendance logs matched your filter criteria."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Check In</th>
                    <th className="py-3 px-4">Check Out</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {getEmployeeName(r.employee_id)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-xs">{r.attendance_date}</td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {r.check_in
                          ? new Date(r.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : '--:--'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {r.check_out
                          ? new Date(r.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : '--:--'}
                      </td>
                      <td className="py-3.5 px-4">{getStatusBadge(r.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};
