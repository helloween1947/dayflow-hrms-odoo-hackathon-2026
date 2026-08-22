import { apiRequest } from './client';
import { LeaveCreate, LeaveResponse, LeaveDecision } from '../types';

export const leaveApi = {
  applyLeave: (data: LeaveCreate): Promise<LeaveResponse> => {
    return apiRequest<LeaveResponse>('/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getMyLeaves: (params?: { status?: string; leave_type?: string }): Promise<LeaveResponse[]> => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.leave_type) query.append('leave_type', params.leave_type);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<LeaveResponse[]>(`/leaves/me${queryString}`);
  },

  getSingleLeave: (leaveId: number): Promise<LeaveResponse> => {
    return apiRequest<LeaveResponse>(`/leaves/${leaveId}`);
  },

  // Admin Endpoints
  getAdminLeaves: (params?: {
    status?: string;
    employee_id?: number;
    leave_type?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<LeaveResponse[]> => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.employee_id) query.append('employee_id', String(params.employee_id));
    if (params?.leave_type) query.append('leave_type', params.leave_type);
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<LeaveResponse[]>(`/admin/leaves${queryString}`);
  },

  decideLeaveAdmin: (leaveId: number, decision: LeaveDecision): Promise<LeaveResponse> => {
    return apiRequest<LeaveResponse>(`/admin/leaves/${leaveId}/decision`, {
      method: 'PATCH',
      body: JSON.stringify(decision),
    });
  },
};
