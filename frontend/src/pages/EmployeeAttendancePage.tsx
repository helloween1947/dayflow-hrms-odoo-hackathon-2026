import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { attendanceApi } from '../api/attendance';
import { AttendanceRecord, AttendanceAnalytics } from '../types';
import { useToast } from '../components/ui/Toast';
import {
  CalendarCheck,
  Clock,
  Calendar,
  CheckCircle2,
  Filter,
  UserCheck,
  UserX,
  AlertCircle
} from 'lucide-react';

export const EmployeeAttendancePage: React.FC = () => {
  const { showToast } = useToast();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<AttendanceAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [list, stats] = await Promise.all([
        attendanceApi.getMyAttendance({ start_date: startDate || undefined, end_date: endDate || undefined }),
        attendanceApi.getMyAnalytics({ start_date: startDate || undefined, end_date: endDate || undefined }),
      ]);
      setRecords(list);
      setAnalytics(stats);
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch attendance history', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [startDate, endDate]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecord = records.find((r) => r.attendance_date === todayStr);

  const handleCheckIn = async () => {
    try {
      setIsActionLoading(true);
      await attendanceApi.checkIn();
      showToast('Checked in successfully!', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Check-in failed', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setIsActionLoading(true);
      await attendanceApi.checkOut();
      showToast('Checked out successfully!', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Check-out failed', 'error');
    } finally {
      setIsActionLoading(false);
    }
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
    <Layout title="My Attendance">
      <div className="space-y-8">
        {/* Top Actions & Check-In Widget */}
        <Card className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30">
                Today's Log • {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <h2 className="text-xl font-bold text-white pt-1">Daily Attendance Punch</h2>
              <p className="text-xs text-slate-300">
                {todayRecord?.check_in
                  ? todayRecord.check_out
                    ? 'Checked out for the day'
                    : `Checked in at ${new Date(todayRecord.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'You have not checked in yet today'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {!todayRecord?.check_in ? (
                <Button
                  variant="success"
                  size="lg"
                  onClick={handleCheckIn}
                  isLoading={isActionLoading}
                  leftIcon={<CalendarCheck className="w-5 h-5" />}
                  className="shadow-lg shadow-emerald-600/30"
                >
                  Check In Now
                </Button>
              ) : !todayRecord?.check_out ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleCheckOut}
                  isLoading={isActionLoading}
                  leftIcon={<Clock className="w-5 h-5" />}
                  className="bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30"
                >
                  Check Out Now
                </Button>
              ) : (
                <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-4 py-2.5 rounded-xl font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Check-in/out completed for today</span>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Attendance Statistics Cards */}
        {analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Attendance Rate"
              value={`${analytics.attendance_percentage}%`}
              subtitle="Calculated ratio"
              icon={<UserCheck className="w-5 h-5" />}
              iconBgColor="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="Present Days"
              value={analytics.present}
              subtitle="Days present"
              icon={<CheckCircle2 className="w-5 h-5" />}
              iconBgColor="bg-indigo-100 text-indigo-700"
            />
            <StatCard
              title="Absent Days"
              value={analytics.absent}
              subtitle="Days absent"
              icon={<UserX className="w-5 h-5" />}
              iconBgColor="bg-rose-100 text-rose-700"
            />
            <StatCard
              title="Total Logged"
              value={analytics.total_records}
              subtitle="Recorded days"
              icon={<Calendar className="w-5 h-5" />}
              iconBgColor="bg-sky-100 text-sky-700"
            />
          </div>
        )}

        {/* History Table & Filters */}
        <Card title="Attendance Logs History" description="Filter and view past attendance records">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pb-6 mb-6 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <Filter className="w-4 h-4 text-slate-400" />
              <span>Filters:</span>
            </div>

            <div className="flex flex-1 flex-col sm:flex-row gap-3 w-full">
              <Input
                type="date"
                label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full sm:w-44"
              />
              <Input
                type="date"
                label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full sm:w-44"
              />
              {(startDate || endDate) && (
                <div className="flex items-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                    }}
                    className="text-xs text-slate-500"
                  >
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Records Table */}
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
              description="Check in today to start logging your attendance history."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/50">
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
                        {r.attendance_date}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {r.check_in
                          ? new Date(r.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                          : '--:--'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {r.check_out
                          ? new Date(r.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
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
