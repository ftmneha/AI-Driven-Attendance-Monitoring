import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SwitchMode } from '../vendor/watermelon/SwitchMode';

const ROLE_LABELS = {
  admin: 'Admin',
  monitoring_officer: 'Monitoring Officer',
  centre_manager: 'Centre Manager',
};

export default function TopBar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const roleText = ROLE_LABELS[user?.role] || user?.role || 'User';

  return (
    <header className="border-rule bg-paper/85 sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b px-4 backdrop-blur-md sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="border-rule bg-paper-raised text-ink hover:border-blue inline-flex size-9 items-center justify-center rounded-xl border lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <p className="text-ink-soft hidden text-xs font-medium sm:block">
          Compliance &amp; Occupancy Register
        </p>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <SwitchMode />

        <div className="border-rule bg-paper-raised hidden items-center gap-2.5 rounded-full border py-1 pr-3 pl-3.5 sm:inline-flex">
          <span className="text-sm font-semibold">{user?.full_name}</span>
          <span className="bg-blue/15 text-blue rounded-full px-2.5 py-0.5 text-xs font-semibold">
            {roleText}
          </span>
        </div>

        <button
          type="button"
          onClick={() => logout()}
          className="border-rule bg-paper-raised hover:border-crimson hover:text-crimson inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors"
        >
          <LogOut className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
