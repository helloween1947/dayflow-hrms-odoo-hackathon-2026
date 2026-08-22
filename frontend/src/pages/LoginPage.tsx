import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Building2, AlertCircle, Key, User } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please provide both email and password');
      return;
    }

    try {
      setIsLoading(true);
      const user = await login({ email, password });
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/employee/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail('admin@dayflow.com');
    setPassword('Admin@12345');
    setError(null);
  };

  const fillDemoEmployee = () => {
    setEmail('employee@dayflow.com');
    setPassword('Employee@12345');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white shadow-xl shadow-indigo-500/20 mb-2">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">DAYFLOW HRMS</h1>
          <p className="text-xs font-medium text-slate-400">Enterprise Human Resource Management Platform</p>
        </div>

        {/* Login Form Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-2xl text-slate-900 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 text-center pb-3 border-b border-slate-100">
              Sign In to Your Account
            </h2>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-4 pt-1">
              <Input
                label="Email Address"
                type="email"
                placeholder="admin@dayflow.com or employee@dayflow.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-600"
              />

              <Input
                label="Password"
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-600"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/30 mt-6"
              isLoading={isLoading}
            >
              Sign In
            </Button>
          </form>

          {/* Quick Demo Credentials Assistant */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider text-center">
              Quick One-Click Demo Login
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={fillDemoAdmin}
                className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 text-xs font-semibold transition-colors flex flex-col items-center gap-1 text-center cursor-pointer"
              >
                <div className="flex items-center gap-1 font-bold text-amber-700">
                  <Key className="w-3.5 h-3.5" />
                  <span>HR Admin</span>
                </div>
                <span className="text-[10px] text-amber-800 font-normal">admin@dayflow.com</span>
              </button>

              <button
                type="button"
                onClick={fillDemoEmployee}
                className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 hover:bg-sky-100 text-xs font-semibold transition-colors flex flex-col items-center gap-1 text-center cursor-pointer"
              >
                <div className="flex items-center gap-1 font-bold text-sky-700">
                  <User className="w-3.5 h-3.5" />
                  <span>Employee</span>
                </div>
                <span className="text-[10px] text-sky-800 font-normal">employee@dayflow.com</span>
              </button>
            </div>
          </div>
        </div>

        {/* Register Link */}
        <p className="text-center text-xs text-slate-400">
          Don't have an account yet?{' '}
          <Link to="/register" className="text-indigo-400 font-semibold hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
};
