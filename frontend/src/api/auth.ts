import { apiRequest } from './client';
import { UserLoginRequest, UserRegisterRequest, TokenResponse, CurrentUserResponse } from '../types';

export const authApi = {
  login: (credentials: UserLoginRequest): Promise<TokenResponse> => {
    return apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  register: (userData: UserRegisterRequest): Promise<CurrentUserResponse> => {
    return apiRequest<CurrentUserResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  getMe: (): Promise<CurrentUserResponse> => {
    return apiRequest<CurrentUserResponse>('/auth/me');
  },
};
