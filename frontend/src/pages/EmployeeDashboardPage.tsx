import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { employeeApi } from '../api/employee';
import { attendanceApi } from '../api/attendance';
import { EmployeeDashboardResponse, AttendanceRecord } from '../types';
import { useToast } from '../components/ui/Toast';
import {
  CalendarCheck,
  CalendarOff,
  WalletCards,
  UserCheck,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const EmployeeDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [dashboardData, setDashboardData] = useState<EmployeeDashboardResponse | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckInLoading, setIsCheckInLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [dash, attendanceList] = await Promise.all([
        employeeApi.getMyDashboard(),
        attendanceApi.getMyAttendance(),
      ]);

      setDashboardData(dash);

      const todayStr = new Date().toISOString().split('T')[0];
      const todayRec = attendanceList.find((a) => a.attendance_date === todayStr);
      setTodayAttendance(todayRec || null);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard metrics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCheckIn = async () => {
    try {
      setIsCheckInLoading(true);
      await attendanceApi.checkIn();
      showToast('Checked in successfully!', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Check-in failed', 'error');
    } finally {
      setIsCheckInLoading(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setIsCheckInLoading(true);
      await attendanceApi.checkOut();
      showToast('Checked out successfully!', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Check-out failed', 'error');
    } finally {
      setIsCheckInLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <Layout title="Employee Dashboard">
      <div className="space-y-8">
        {/* Welcome Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 md:p-8 text-white shadow-xl">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30 mb-2">
                Employee Overview
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Welcome back, {user?.full_name}! 👋
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">
                {dashboardData?.designation || 'Team Member'} • {dashboardData?.department || 'Department'} • Code: {dashboardData?.employee_code || '---'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/employee/profile">
                <Button variant="outline" className="bg-white/10 text-white border-white/20 hover:bg-white/20">
                  View Profile
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* KPI Summary Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-28" />
            ))}
          </div>
        ) : error ? (
          <Card className="bg-rose-50 border-rose-200 p-4 text-rose-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Attendance"
              value={`${dashboardData?.widgets.attendance_percentage || 100}%`}
              subtitle="Present record"
              icon={<UserCheck className="w-6 h-6" />}
              iconBgColor="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="Approved Leaves"
              value={dashboardData?.widgets.total_leaves_taken || 0}
              subtitle="Total days approved"
              icon={<CalendarOff className="w-6 h-6" />}
              iconBgColor="bg-indigo-100 text-indigo-700"
            />
            <StatCard
              title="Pending Requests"
              value={dashboardData?.widgets.pending_leaves || 0}
              subtitle="Awaiting decision"
              icon={<Clock className="w-6 h-6" />}
              iconBgColor="bg-amber-100 text-amber-700"
            />
            <StatCard
              title="Net Salary"
              value={formatCurrency(dashboardData?.widgets.current_net_salary || 0)}
              subtitle="Current month"
              icon={<WalletCards className="w-6 h-6" />}
              iconBgColor="bg-sky-100 text-sky-700"
            />
          </div>
        )}

        {/* Main Dashboard Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Attendance Widget */}
          <Card title="Today's Attendance" description="Daily check-in / check-out status" className="lg:col-span-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status:</span>
                  <Badge
                    variant={
                      todayAttendance?.check_in
                        ? todayAttendance.check_out
                          ? 'neutral'
                          : 'success'
                        : 'warning'
                    }
                  >
                    {todayAttendance?.check_in
                      ? todayAttendance.check_out
                        ? 'COMPLETED FOR TODAY'
                        : 'PRESENT (CHECKED IN)'
                      : 'NOT CHECKED IN TODAY'}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700 pt-2">
                  <div>
                    <span className="text-xs text-slate-400 block">Check In Time</span>
                    <span className="font-semibold text-slate-900">
                      {todayAttendance?.check_in
                        ? new Date(todayAttendance.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '--:--'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">Check Out Time</span>
                    <span className="font-semibold text-slate-900">
                      {todayAttendance?.check_out
                        ? new Date(todayAttendance.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '--:--'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                {!todayAttendance?.check_in ? (
                  <Button
                    variant="success"
                    size="md"
                    onClick={handleCheckIn}
                    isLoading={isCheckInLoading}
                    leftIcon={<CalendarCheck className="w-4 h-4" />}
                  >
                    Check In Now
                  </Button>
                ) : !todayAttendance?.check_out ? (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleCheckOut}
                    isLoading={isCheckInLoading}
                    leftIcon={<Clock className="w-4 h-4" />}
                  >
                    Check Out Now
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Day Completed</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100">
              <span>View full attendance history and logs</span>
              <Link to="/employee/attendance" className="font-semibold text-indigo-600 hover:underline">
                View History →
              </Link>
            </div>
          </Card>

          {/* Upcoming Holidays & Quick Links */}
          <div className="space-y-6">
            <Card title="Upcoming Holidays" description="Company calendar">
              <div className="space-y-3">
                {dashboardData?.widgets.upcoming_holidays.map((h, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-md bg-indigo-50 text-indigo-600">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{h.name}</p>
                        <p className="text-[10px] text-slate-500">{h.date}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Quick Actions">
              <div className="grid grid-cols-2 gap-2">
                <Link to="/employee/leave">
                  <Button variant="outline" size="sm" className="w-full justify-start">
                    <CalendarOff className="w-4 h-4 text-indigo-600 mr-1.5" />
                    Apply Leave
                  </Button>
                </Link>
                <Link to="/employee/payroll">
                  <Button variant="outline" size="sm" className="w-full justify-start">
                    <WalletCards className="w-4 h-4 text-sky-600 mr-1.5" />
                    View Payroll
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};
