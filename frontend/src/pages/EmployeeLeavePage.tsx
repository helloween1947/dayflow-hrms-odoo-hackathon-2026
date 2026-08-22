import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { leaveApi } from '../api/leave';
import { LeaveResponse } from '../types';
import { useToast } from '../components/ui/Toast';
import { CalendarOff, Plus, AlertCircle, Clock, CheckCircle2, XCircle, Filter } from 'lucide-react';

export const EmployeeLeavePage: React.FC = () => {
  const { showToast } = useToast();

  const [leaves, setLeaves] = useState<LeaveResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [leaveType, setLeaveType] = useState('Paid Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');

  const loadLeaves = async () => {
    try {
      setIsLoading(true);
      const list = await leaveApi.getMyLeaves({ status: statusFilter || undefined });
      setLeaves(list);
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch leave requests', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, [statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!startDate || !endDate) {
      setFormError('Please select both start date and end date');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setFormError('End date cannot be before start date');
      return;
    }

    try {
      setIsSubmitting(true);
      await leaveApi.applyLeave({
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        reason: reason || undefined,
      });

      showToast('Leave request submitted successfully!', 'success');
      setIsModalOpen(false);
      // Reset Form
      setStartDate('');
      setEndDate('');
      setReason('');
      await loadLeaves();
    } catch (err: any) {
      setFormError(err.message || 'Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const st = status.toUpperCase();
    if (st.includes('APPROVED')) return <Badge variant="success">APPROVED</Badge>;
    if (st.includes('REJECTED')) return <Badge variant="danger">REJECTED</Badge>;
    return <Badge variant="warning">PENDING</Badge>;
  };

  return (
    <Layout title="Leave Requests">
      <div className="space-y-6">
        {/* Header Action Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl">
          <div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30 mb-2">
              Time Off Management
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Leave Applications</h1>
            <p className="text-xs text-slate-300 mt-0.5">Apply for paid, sick, or unpaid leave and track approval status</p>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={() => setIsModalOpen(true)}
            leftIcon={<Plus className="w-5 h-5" />}
            className="bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 shrink-0"
          >
            Apply for Leave
          </Button>
        </div>

        {/* Leaves Table */}
        <Card title="My Leave Applications History">
          {/* Filters Bar */}
          <div className="flex items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <Filter className="w-4 h-4 text-slate-400" />
              <span>Status Filter:</span>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-12 w-full" />
              ))}
            </div>
          ) : leaves.length === 0 ? (
            <EmptyState
              icon={<CalendarOff className="w-10 h-10 text-slate-400" />}
              title="No leave requests found"
              description="You have not submitted any leave applications yet."
              action={
                <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)}>
                  Apply for Leave Now
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Leave Type</th>
                    <th className="py-3 px-4">Start Date</th>
                    <th className="py-3 px-4">End Date</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">HR Comments</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{l.leave_type}</td>
                      <td className="py-3.5 px-4 text-slate-600">{l.start_date}</td>
                      <td className="py-3.5 px-4 text-slate-600">{l.end_date}</td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{l.reason || 'N/A'}</td>
                      <td className="py-3.5 px-4">{getStatusBadge(l.status)}</td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs italic">
                        {l.admin_comment || l.remarks || '---'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Apply Leave Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Apply for Leave"
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Leave Type
              </label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="Paid Leave">Paid Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Unpaid Leave">Unpaid Leave</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Reason / Remarks
              </label>
              <textarea
                rows={3}
                placeholder="State the reason for your leave request..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                Submit Request
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  );
};
