import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EmployeeDashboardPage } from './pages/EmployeeDashboardPage';
import { EmployeeProfilePage } from './pages/EmployeeProfilePage';
import { EmployeeAttendancePage } from './pages/EmployeeAttendancePage';
import { EmployeeLeavePage } from './pages/EmployeeLeavePage';
import { EmployeePayrollPage } from './pages/EmployeePayrollPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminEmployeesPage } from './pages/AdminEmployeesPage';
import { AdminEmployeeDetailPage } from './pages/AdminEmployeeDetailPage';
import { AdminAttendancePage } from './pages/AdminAttendancePage';
import { AdminLeavesPage } from './pages/AdminLeavesPage';
import { AdminPayrollPage } from './pages/AdminPayrollPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { Skeleton } from './components/ui/Skeleton';

// Protected Route Wrapper for Authenticated Users
const ProtectedRoute: React.FC<{ children: React.ReactNode; requiredRole?: 'ADMIN' | 'EMPLOYEE' }> = ({
  children,
  requiredRole,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 p-4 text-white">
        <Skeleton className="w-12 h-12 rounded-2xl bg-indigo-600/40 animate-bounce" />
        <p className="text-xs text-slate-400 font-medium">Loading Dayflow HRMS Session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole === 'ADMIN' && user?.role !== 'ADMIN') {
    return <Navigate to="/employee/dashboard" replace />;
  }

  return <>{children}</>;
};

// Root index smart redirect based on session role
const HomeRedirect: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to="/employee/dashboard" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Employee Self-Service Routes */}
            <Route
              path="/employee/dashboard"
              element={
                <ProtectedRoute>
                  <EmployeeDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/profile"
              element={
                <ProtectedRoute>
                  <EmployeeProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/attendance"
              element={
                <ProtectedRoute>
                  <EmployeeAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/leave"
              element={
                <ProtectedRoute>
                  <EmployeeLeavePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/payroll"
              element={
                <ProtectedRoute>
                  <EmployeePayrollPage />
                </ProtectedRoute>
              }
            />

            {/* HR Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/employees"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminEmployeesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/employees/:id"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminEmployeeDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/attendance"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/leaves"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLeavesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payroll"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminPayrollPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback 404 Route */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
};

export default App;
