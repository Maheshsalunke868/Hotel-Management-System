import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Lock, Mail, ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../utils/format';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@saffronplate.com' },
  { role: 'Manager', email: 'manager@saffronplate.com' },
  { role: 'Chef', email: 'chef@saffronplate.com' },
  { role: 'Waiter', email: 'waiter@saffronplate.com' },
  { role: 'Cashier', email: 'cashier@saffronplate.com' },
  { role: 'Customer', email: 'customer@saffronplate.com' },
];

export default function LoginPage() {
  const { user: currentUser, login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      toast.success(`Welcome back, ${loggedIn.name}! (${loggedIn.role})`);
      navigate(getRoleHomePath(loggedIn.role), { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please verify your email and password.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, role) => {
    setEmail(demoEmail);
    setPassword('Demo@1234');
    setErrorMsg('');
    toast.success(`${role} demo credentials filled — click Sign In`);
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl md:grid-cols-5">
        <div className="flex flex-col justify-between bg-[#0f172a] p-8 text-white md:col-span-2">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500">
                <Flame className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold">SaffronPlate</span>
            </div>
            <h2 className="mt-6 text-2xl font-bold leading-snug">
              Role-Based Restaurant Control Center
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Click any demo role below to auto-fill its email and password, or sign in with your
              registered account.
            </p>
          </div>

          <div className="mt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-400">
              Demo Login Credentials (Password: Demo@1234)
            </p>
            <div className="mt-3 space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => fillDemo(acc.email, acc.role)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left hover:border-orange-500 transition"
                >
                  <span className="text-xs font-bold text-orange-400">{acc.role}</span>
                  <span className="text-[11px] font-mono text-slate-300">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-8 md:col-span-3 sm:p-10">
          {currentUser && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <span>
                Currently signed in as <b>{currentUser.name}</b> ({currentUser.role})
              </span>
              <div className="flex gap-2">
                <Link
                  to={getRoleHomePath(currentUser.role)}
                  className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                >
                  Open Portal
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg border border-emerald-300 px-2.5 py-1 font-bold hover:bg-emerald-100"
                >
                  Switch Account
                </button>
              </div>
            </div>
          )}

          <h1 className="text-2xl font-extrabold text-slate-900">Sign In to Your Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter your email and password or pick a demo account on the left.
          </p>

          {errorMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@saffronplate.com"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 disabled:opacity-60 transition"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New customer?{' '}
            <Link to="/register" className="font-bold text-orange-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
