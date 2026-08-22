import { apiRequest } from './client';
import { AttendanceRecord, AttendanceAnalytics } from '../types';

export const attendanceApi = {
  checkIn: (): Promise<AttendanceRecord> => {
    return apiRequest<AttendanceRecord>('/attendance/check-in', {
      method: 'POST',
    });
  },

  checkOut: (): Promise<AttendanceRecord> => {
    return apiRequest<AttendanceRecord>('/attendance/check-out', {
      method: 'POST',
    });
  },

  getMyAttendance: (params?: { start_date?: string; end_date?: string }): Promise<AttendanceRecord[]> => {
    const query = new URLSearchParams();
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<AttendanceRecord[]>(`/attendance/me${queryString}`);
  },

  getMyAnalytics: (params?: { start_date?: string; end_date?: string }): Promise<AttendanceAnalytics> => {
    const query = new URLSearchParams();
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<AttendanceAnalytics>(`/attendance/analytics${queryString}`);
  },

  // Admin Endpoints
  getAdminAttendance: (params?: {
    employee_id?: number;
    start_date?: string;
    end_date?: string;
    status?: string;
  }): Promise<AttendanceRecord[]> => {
    const query = new URLSearchParams();
    if (params?.employee_id) query.append('employee_id', String(params.employee_id));
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);
    if (params?.status) query.append('status', params.status);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<AttendanceRecord[]>(`/admin/attendance${queryString}`);
  },

  getAdminAnalytics: (params?: {
    employee_id?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<AttendanceAnalytics> => {
    const query = new URLSearchParams();
    if (params?.employee_id) query.append('employee_id', String(params.employee_id));
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<AttendanceAnalytics>(`/admin/attendance/analytics${queryString}`);
  },
};
