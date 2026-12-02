import { ArrowLeft, BellRing, Building2, LayoutDashboard, UploadCloud, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Mark } from '../landing/Nav';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/centres', label: 'Centres', icon: Building2 },
  { to: '/upload', label: 'Upload', icon: UploadCloud },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const scopeLabel = user?.role === 'centre_manager' && user?.centre_id ? `Centre: ${user.centre_id}` : 'All 4 centres';

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        aria-label="Primary navigation"
        className={`border-rule bg-paper-deep fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] shrink-0 flex-col border-r transition-transform duration-200 lg:static lg:max-w-none lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-rule flex h-16 items-center justify-between border-b px-5">
          <Link to="/dashboard" onClick={onClose} className="flex items-center gap-2.5">
            <Mark className="size-7" />
            <span className="font-display text-2xl font-extrabold tracking-tight">AI Attendance</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="text-ink-soft hover:text-ink rounded-lg p-1.5 lg:hidden"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                  isActive
                    ? 'bg-ink text-paper shadow-xs'
                    : 'text-ink-soft hover:bg-paper-raised hover:text-ink'
                }`
              }
            >
              <Icon className="size-[18px] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-rule space-y-3 border-t p-4">
          <div className="border-rule bg-paper-raised rounded-xl border px-3.5 py-2.5">
            <p className="text-ink-soft text-[11px] font-semibold tracking-wider uppercase">Scope</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums">{scopeLabel}</p>
          </div>
          <Link
            to="/"
            onClick={onClose}
            className="text-ink-soft hover:text-ink inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Overview landing page
          </Link>
        </div>
      </aside>
    </>
  );
}
