import React, { useEffect, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { payrollApi } from '../api/payroll';
import { Payroll } from '../types';
import { useToast } from '../components/ui/Toast';
import { WalletCards, DollarSign, PlusCircle, MinusCircle, ShieldCheck } from 'lucide-react';

export const EmployeePayrollPage: React.FC = () => {
  const { showToast } = useToast();

  const [payroll, setPayroll] = useState<Payroll | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadPayroll = async () => {
    try {
      setIsLoading(true);
      const res = await payrollApi.getMyPayroll();
      setPayroll(res);
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch payroll data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPayroll();
  }, []);

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num || 0);
  };

  if (isLoading) {
    return (
      <Layout title="My Payroll">
        <div className="space-y-6">
          <Skeleton className="h-44" />
          <Skeleton className="h-64" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="My Payroll & Compensation">
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Salary Banner Card */}
        <Card className="p-8 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30 mb-2">
                Monthly Net Compensation
              </span>
              <h1 className="text-4xl font-black text-emerald-400 tracking-tight">
                {formatCurrency(payroll?.net_salary || 0)}
              </h1>
              <p className="text-xs text-slate-300 pt-1">
                Last updated: {payroll?.updated_at ? new Date(payroll.updated_at).toLocaleDateString() : 'N/A'}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-white/10 px-4 py-3 rounded-xl border border-white/20 text-xs font-semibold">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <span>Verified HR Payroll Record</span>
            </div>
          </div>
        </Card>

        {/* Detailed Breakdown Card */}
        <Card title="Compensation Breakdown" description="Itemized monthly salary components">
          <div className="space-y-4">
            {/* Basic Salary */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-indigo-100 text-indigo-700">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Basic Salary</h4>
                  <p className="text-xs text-slate-500">Base contractual compensation</p>
                </div>
              </div>
              <span className="text-base font-bold text-slate-900">
                {formatCurrency(payroll?.basic_salary || 0)}
              </span>
            </div>

            {/* Allowances */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-700">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Total Allowances</h4>
                  <p className="text-xs text-slate-500">Housing, transport, and special bonuses</p>
                </div>
              </div>
              <span className="text-base font-bold text-emerald-700">
                + {formatCurrency(payroll?.allowances || 0)}
              </span>
            </div>

            {/* Deductions */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-rose-50/60 border border-rose-200/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-rose-100 text-rose-700">
                  <MinusCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Total Deductions</h4>
                  <p className="text-xs text-slate-500">Taxes, health insurance, and contributions</p>
                </div>
              </div>
              <span className="text-base font-bold text-rose-700">
                - {formatCurrency(payroll?.deductions || 0)}
              </span>
            </div>

            {/* Net Total Summary */}
            <div className="flex items-center justify-between p-5 rounded-xl bg-slate-900 text-white mt-6">
              <div>
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300">Total Take-Home Pay</h4>
                <p className="text-xs text-slate-400">Basic + Allowances - Deductions</p>
              </div>
              <span className="text-2xl font-black text-emerald-400">
                {formatCurrency(payroll?.net_salary || 0)}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
};
