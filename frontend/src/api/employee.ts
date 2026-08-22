import { apiRequest } from './client';
import {
  Employee,
  EmployeeSelfUpdate,
  EmployeeDashboardResponse,
  EmployeeCreate,
  EmployeeUpdate
} from '../types';

export const employeeApi = {
  getMyProfile: (): Promise<Employee> => {
    return apiRequest<Employee>('/employees/me');
  },

  updateMyProfile: (data: EmployeeSelfUpdate): Promise<Employee> => {
    return apiRequest<Employee>('/employees/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getMyDashboard: (): Promise<EmployeeDashboardResponse> => {
    return apiRequest<EmployeeDashboardResponse>('/employees/me/dashboard');
  },

  // Admin Endpoints
  getAdminEmployees: (params?: {
    search?: string;
    department?: string;
    is_active?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<Employee[]> => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.department) query.append('department', params.department);
    if (params?.is_active !== undefined) query.append('is_active', String(params.is_active));
    if (params?.page) query.append('page', String(params.page));
    if (params?.page_size) query.append('page_size', String(params.page_size));

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<Employee[]>(`/admin/employees${queryString}`);
  },

  createEmployeeAdmin: (data: EmployeeCreate): Promise<Employee> => {
    return apiRequest<Employee>('/admin/employees', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getEmployeeAdmin: (employeeId: number): Promise<Employee> => {
    return apiRequest<Employee>(`/admin/employees/${employeeId}`);
  },

  updateEmployeeAdmin: (employeeId: number, data: EmployeeUpdate): Promise<Employee> => {
    return apiRequest<Employee>(`/admin/employees/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};
