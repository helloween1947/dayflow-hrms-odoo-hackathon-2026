import { apiRequest } from './client';
import { Payroll, PayrollUpdate } from '../types';

export const payrollApi = {
  getMyPayroll: (): Promise<Payroll> => {
    return apiRequest<Payroll>('/payroll/me');
  },

  // Admin Endpoints
  getAdminPayroll: (): Promise<Payroll[]> => {
    return apiRequest<Payroll[]>('/admin/payroll');
  },

  getAdminPayrollEmployee: (employeeId: number): Promise<Payroll> => {
    return apiRequest<Payroll>(`/admin/payroll/${employeeId}`);
  },

  updateAdminPayroll: (employeeId: number, data: PayrollUpdate): Promise<Payroll> => {
    return apiRequest<Payroll>(`/admin/payroll/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};
