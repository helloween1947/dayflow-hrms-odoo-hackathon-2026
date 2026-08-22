import React, { createContext, useContext, useState, useEffect } from 'react';
import { CurrentUserResponse, UserLoginRequest, UserRegisterRequest } from '../types';
import { authApi } from '../api/auth';
import { getStoredToken, setStoredToken } from '../api/client';

interface AuthContextType {
  user: CurrentUserResponse | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: UserLoginRequest) => Promise<CurrentUserResponse>;
  register: (userData: UserRegisterRequest) => Promise<CurrentUserResponse>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CurrentUserResponse | null>(null);
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentUser = async () => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const currentUser = await authApi.getMe();
      setUser(currentUser);
    } catch (err) {
      console.error('Failed to restore session:', err);
      setStoredToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();

    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      setStoredToken(null);
    };

    window.addEventListener('dayflow_unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('dayflow_unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (credentials: UserLoginRequest): Promise<CurrentUserResponse> => {
    const response = await authApi.login(credentials);
    setStoredToken(response.access_token);
    setToken(response.access_token);
    setUser(response.user);
    return response.user;
  };

  const register = async (userData: UserRegisterRequest): Promise<CurrentUserResponse> => {
    return await authApi.register(userData);
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    await fetchCurrentUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
