import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  Camera,
  ChevronDown,
  Coins,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function DashboardSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const links = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/scan/message', label: 'Message Scan', icon: MessageSquare },
    { to: '/scan/email', label: 'Email Scan', icon: Mail },
    { to: '/scan/url', label: 'URL Scanner', icon: Globe },
    { to: '/scan/screenshot', label: 'Screenshot Scan', icon: Camera },
    { to: '/assistant', label: 'Safety Assistant', icon: Bot },
    { to: '/history', label: 'Scan History', icon: History },
    { to: '/wallet', label: 'Credit Wallet', icon: Wallet },
    { to: '/pricing', label: 'Buy Credits', icon: Coins },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-full lg:w-60 shrink-0">
      <div className="lg:sticky lg:top-24 rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-3 backdrop-blur-md">
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            <ShieldCheck className="h-4 w-4" />
            <span>Security Workspace</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-xs text-[var(--text-secondary)]"
          >
            <span>Menu</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                mobileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        <nav
          className={`${
            mobileOpen ? 'flex' : 'hidden'
          } lg:flex flex-col gap-1 mt-2`}
          aria-label="Dashboard Navigation"
        >
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--primary)]/14 text-[var(--primary)] border border-[var(--primary)]/25'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)] border border-transparent'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex items-center gap-2.5 rounded-xl border border-[var(--critical)]/25 bg-[var(--critical)]/5 px-3 py-2.5 text-sm font-medium text-[var(--critical)] hover:bg-[var(--critical)]/15 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Log Out</span>
          </button>
        </nav>
      </div>
    </aside>
  );
}
