import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mark } from '../components/landing/Nav';
import { SwitchMode } from '../components/vendor/watermelon/SwitchMode';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, isAuthenticated, notice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const target = location.state?.from?.pathname || '/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={target} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    clearNotice();

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate(target, { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || 'Unable to reach the server. Check that the backend is running.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-paper text-ink flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <Mark />
          <span className="font-display text-2xl font-extrabold tracking-tight">AI Attendance</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="text-ink-soft hover:text-ink hidden items-center gap-1.5 text-sm font-medium transition-colors sm:inline-flex"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Overview
          </Link>
          <SwitchMode />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          <div className="border-rule bg-paper-raised ruled rounded-[24px] border p-7 shadow-[0_30px_60px_-30px_rgba(13,20,36,0.35)] sm:p-9">
            <p className="border-rule bg-paper inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
              <span className="bg-turmeric size-2 rounded-full" aria-hidden="true" />
              Role-scoped compliance portal
            </p>

            <h1 className="font-display mt-5 text-5xl leading-[0.95] font-black">
              Sign in to the monitor
            </h1>
            <p className="text-ink-soft mt-3 text-sm leading-relaxed">
              No face recognition or identity tracking — only estimated visible occupancy and equipment counts.
            </p>

            {notice ? (
              <div
                role="status"
                className="border-turmeric/40 bg-turmeric/10 text-turmeric mt-5 rounded-xl border px-4 py-3 text-sm font-medium"
              >
                {notice}
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="border-crimson/40 bg-crimson/10 text-crimson mt-5 rounded-xl border px-4 py-3 text-sm font-medium"
              >
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="username" className="mb-1.5 block text-sm font-semibold">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="e.g. admin, officer, manager_delhi"
                  className="border-rule bg-paper text-ink placeholder:text-ink-soft/60 focus:border-blue w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="border-rule bg-paper text-ink placeholder:text-ink-soft/60 focus:border-blue w-full rounded-xl border py-2.5 pr-11 pl-4 text-sm outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="text-ink-soft hover:text-ink absolute inset-y-0 right-0 flex items-center px-3.5"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bg-ink text-paper hover:bg-blue mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
