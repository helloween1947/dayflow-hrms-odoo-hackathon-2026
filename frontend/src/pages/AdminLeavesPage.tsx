import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { leaveApi } from '../api/leave';
import { employeeApi } from '../api/employee';
import { LeaveResponse, Employee } from '../types';
import { useToast } from '../components/ui/Toast';
import { CalendarOff, CheckCircle2, XCircle, Filter, AlertCircle, MessageSquare } from 'lucide-react';

export const AdminLeavesPage: React.FC = () => {
  const { showToast } = useToast();

  const [leaves, setLeaves] = useState<LeaveResponse[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Decision Modal State
  const [selectedLeave, setSelectedLeave] = useState<LeaveResponse | null>(null);
  const [decisionType, setDecisionType] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [adminComment, setAdminComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  const loadLeaves = async () => {
    try {
      setIsLoading(true);
      const empIdNum = selectedEmployeeId ? parseInt(selectedEmployeeId, 10) : undefined;
      const [list, empList] = await Promise.all([
        leaveApi.getAdminLeaves({
          status: statusFilter || undefined,
          leave_type: leaveTypeFilter || undefined,
          employee_id: empIdNum,
        }),
        employeeApi.getAdminEmployees({ page_size: 100 }),
      ]);

      setLeaves(list);
      setEmployees(empList);
    } catch (err: any) {
      showToast(err.message || 'Failed to load leave requests', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, [statusFilter, leaveTypeFilter, selectedEmployeeId]);

  const openDecisionModal = (leave: LeaveResponse, decision: 'APPROVED' | 'REJECTED') => {
    setSelectedLeave(leave);
    setDecisionType(decision);
    setAdminComment('');
    setFormError(null);
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeave) return;

    try {
      setIsSubmitting(true);
      setFormError(null);

      await leaveApi.decideLeaveAdmin(selectedLeave.id, {
        status: decisionType,
        admin_comment: adminComment || undefined,
      });

      showToast(`Leave request ${decisionType.toLowerCase()} successfully!`, 'success');
      setSelectedLeave(null);
      await loadLeaves();
    } catch (err: any) {
      setFormError(err.message || 'Failed to update leave decision');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getEmployeeName = (empId: number) => {
    const found = employees.find((e) => e.id === empId);
    return found ? `${found.full_name} (${found.employee_code})` : `Employee #${empId}`;
  };

  const getStatusBadge = (status: string) => {
    const st = status.toUpperCase();
    if (st.includes('APPROVED')) return <Badge variant="success">APPROVED</Badge>;
    if (st.includes('REJECTED')) return <Badge variant="danger">REJECTED</Badge>;
    return <Badge variant="warning">PENDING</Badge>;
  };

  return (
    <Layout title="HR Leave Requests Management">
      <div className="space-y-6">
        {/* Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white shadow-xl">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/30 mb-2">
            Admin Approval Desk
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Leave Approvals & Decisions</h1>
          <p className="text-xs text-slate-300 mt-0.5">Review, approve, or reject employee leave applications</p>
        </div>

        {/* Table & Filters Card */}
        <Card title="Leave Applications Queue">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 mb-6 border-b border-slate-100">
            <div className="space-y-1">
              <label className="block text-[10px] font-semibold uppercase text-slate-500">Status Filter</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending Only</option>
                <option value="Approved">Approved Only</option>
                <option value="Rejected">Rejected Only</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-semibold uppercase text-slate-500">Leave Type</label>
              <select
                value={leaveTypeFilter}
                onChange={(e) => setLeaveTypeFilter(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="">All Leave Types</option>
                <option value="Paid Leave">Paid Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Unpaid Leave">Unpaid Leave</option>
              </select>
            </div>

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
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-14 w-full" />
              ))}
            </div>
          ) : leaves.length === 0 ? (
            <EmptyState
              icon={<CalendarOff className="w-10 h-10 text-slate-400" />}
              title="No leave requests found"
              description="No applications match your filter selection."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Leave Type</th>
                    <th className="py-3 px-4">Dates</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">HR Comments</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.map((l) => {
                    const isPending = l.status.toUpperCase().includes('PENDING');
                    return (
                      <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {getEmployeeName(l.employee_id)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">{l.leave_type}</td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-600">
                          {l.start_date} → {l.end_date}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{l.reason || '---'}</td>
                        <td className="py-3.5 px-4">{getStatusBadge(l.status)}</td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 italic">
                          {l.admin_comment || l.remarks || '---'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="success"
                                size="sm"
                                onClick={() => openDecisionModal(l, 'APPROVED')}
                                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => openDecisionModal(l, 'REJECTED')}
                                leftIcon={<XCircle className="w-3.5 h-3.5" />}
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">Decision finalized</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Decision Modal */}
        <Modal
          isOpen={!!selectedLeave}
          onClose={() => setSelectedLeave(null)}
          title={`Confirm Decision: ${decisionType === 'APPROVED' ? 'Approve' : 'Reject'} Leave Request`}
          maxWidth="md"
        >
          <form onSubmit={handleDecisionSubmit} className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs text-slate-700">
              <p><strong className="text-slate-900">Employee:</strong> {selectedLeave ? getEmployeeName(selectedLeave.employee_id) : ''}</p>
              <p><strong className="text-slate-900">Leave Type:</strong> {selectedLeave?.leave_type}</p>
              <p><strong className="text-slate-900">Date Range:</strong> {selectedLeave?.start_date} to {selectedLeave?.end_date}</p>
              <p><strong className="text-slate-900">Reason:</strong> {selectedLeave?.reason || 'None provided'}</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Admin Comment / Remarks
              </label>
              <textarea
                rows={3}
                placeholder="Provide HR decision justification or remarks..."
                value={adminComment}
                onChange={(e) => setAdminComment(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setSelectedLeave(null)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={decisionType === 'APPROVED' ? 'success' : 'danger'}
                isLoading={isSubmitting}
              >
                Confirm {decisionType === 'APPROVED' ? 'Approval' : 'Rejection'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  );
};
