import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { payrollApi } from '../api/payroll';
import { employeeApi } from '../api/employee';
import { Payroll, Employee } from '../types';
import { useToast } from '../components/ui/Toast';
import { WalletCards, Edit3, CheckCircle2, DollarSign, AlertCircle } from 'lucide-react';

export const AdminPayrollPage: React.FC = () => {
  const { showToast } = useToast();

  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Edit Modal State
  const [selectedPayroll, setSelectedPayroll] = useState<Payroll | null>(null);
  const [basicSalary, setBasicSalary] = useState('');
  const [allowances, setAllowances] = useState('');
  const [deductions, setDeductions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [payrollList, empList] = await Promise.all([
        payrollApi.getAdminPayroll(),
        employeeApi.getAdminEmployees({ page_size: 100 }),
      ]);
      setPayrolls(payrollList);
      setEmployees(empList);
    } catch (err: any) {
      showToast(err.message || 'Failed to load payroll data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditModal = (p: Payroll) => {
    setSelectedPayroll(p);
    setBasicSalary(String(p.basic_salary));
    setAllowances(String(p.allowances));
    setDeductions(String(p.deductions));
    setFormError(null);
  };

  const handleUpdatePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayroll) return;

    try {
      setIsSubmitting(true);
      setFormError(null);

      const basicNum = parseFloat(basicSalary) || 0;
      const allowNum = parseFloat(allowances) || 0;
      const dedNum = parseFloat(deductions) || 0;

      await payrollApi.updateAdminPayroll(selectedPayroll.employee_id, {
        basic_salary: basicNum,
        allowances: allowNum,
        deductions: dedNum,
      });

      showToast('Payroll salary updated successfully!', 'success');
      setSelectedPayroll(null);
      await loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to update salary structure');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getEmployeeName = (empId: number) => {
    const found = employees.find((e) => e.id === empId);
    return found ? `${found.full_name} (${found.employee_code})` : `Employee #${empId}`;
  };

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num || 0);
  };

  // Preview calculated net salary
  const calculatedNet = (parseFloat(basicSalary) || 0) + (parseFloat(allowances) || 0) - (parseFloat(deductions) || 0);

  return (
    <Layout title="Payroll & Salary Administration">
      <div className="space-y-6">
        {/* Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white shadow-xl">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/30 mb-2">
            Admin Salary Desk
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Staff Compensation Directory</h1>
          <p className="text-xs text-slate-300 mt-0.5">Manage basic salary, allowances, deductions, and take-home pay</p>
        </div>

        {/* Directory Table */}
        <Card title="Organization Payroll Master List">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-14 w-full" />
              ))}
            </div>
          ) : payrolls.length === 0 ? (
            <EmptyState
              icon={<WalletCards className="w-10 h-10 text-slate-400" />}
              title="No payroll records found"
              description="No payroll structures have been created yet."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Basic Salary</th>
                    <th className="py-3 px-4">Allowances</th>
                    <th className="py-3 px-4">Deductions</th>
                    <th className="py-3 px-4">Net Salary</th>
                    <th className="py-3 px-4">Last Updated</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payrolls.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {getEmployeeName(p.employee_id)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">{formatCurrency(p.basic_salary)}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-600">+{formatCurrency(p.allowances)}</td>
                      <td className="py-3.5 px-4 font-mono text-rose-600">-{formatCurrency(p.deductions)}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-base">
                        {formatCurrency(p.net_salary)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {new Date(p.updated_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(p)}
                          leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                        >
                          Edit Salary
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Edit Salary Modal */}
        <Modal
          isOpen={!!selectedPayroll}
          onClose={() => setSelectedPayroll(null)}
          title="Update Employee Compensation Structure"
          maxWidth="md"
        >
          <form onSubmit={handleUpdatePayroll} className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <p className="text-xs text-slate-600">
              Editing compensation for <strong className="text-slate-900">{selectedPayroll ? getEmployeeName(selectedPayroll.employee_id) : ''}</strong>
            </p>

            <Input
              label="Basic Salary ($) *"
              type="number"
              step="0.01"
              value={basicSalary}
              onChange={(e) => setBasicSalary(e.target.value)}
              required
            />

            <Input
              label="Allowances ($) *"
              type="number"
              step="0.01"
              value={allowances}
              onChange={(e) => setAllowances(e.target.value)}
              required
            />

            <Input
              label="Deductions ($) *"
              type="number"
              step="0.01"
              value={deductions}
              onChange={(e) => setDeductions(e.target.value)}
              required
            />

            <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between mt-4">
              <div>
                <span className="text-xs text-slate-400 block font-semibold uppercase">Calculated Net Salary</span>
                <span className="text-xs text-slate-500">Basic + Allowances - Deductions</span>
              </div>
              <span className="text-xl font-black text-emerald-400">
                {formatCurrency(calculatedNet)}
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setSelectedPayroll(null)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                Save Salary Structure
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  );
};
