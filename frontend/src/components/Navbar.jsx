import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Coins,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import Logo from './Logo';
import PrimaryButton from './PrimaryButton';
import SecondaryButton from './SecondaryButton';
import { useTranslation } from '../hooks/useTranslation';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { t } = useTranslation();
  const { isAuthenticated, wallet, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { to: '/', label: t.nav.home || 'Home', end: true },
    { to: '/features', label: t.nav.features },
    { to: '/how-it-works', label: t.nav.howItWorks },
    { to: '/pricing', label: t.nav.pricing || 'Pricing' },
    { to: '/safety-center', label: t.nav.safetyCenter },
  ];

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div
        className={`pointer-events-auto mx-auto max-w-7xl rounded-2xl border backdrop-blur-xl transition-all duration-300 ${
          scrolled
            ? 'border-[var(--border-strong)] bg-[#070B16]/90 shadow-[0_16px_44px_rgba(0,0,0,0.45)]'
            : 'border-[var(--border)] bg-[var(--nav-bg)] shadow-[0_10px_30px_rgba(0,0,0,0.28)]'
        }`}
      >
        <div className="flex h-15 items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center rounded-lg focus-visible:outline-none shrink-0"
            aria-label={t.brand.name}
          >
            <Logo size="sm" layout="full" />
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-0.5"
            aria-label="Primary Navigation"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'text-[var(--primary)] bg-[var(--primary)]/12'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]/70'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Right Controls (No LanguageSelector in Navbar) */}
          <div className="hidden lg:flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <Link
                  to="/wallet"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary)]/18 transition-colors"
                  title="Credit Balance"
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{wallet?.balance ?? 0}</span>
                </Link>

                <Link to="/dashboard">
                  <PrimaryButton size="sm">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    <span>{t.nav.dashboard || 'Dashboard'}</span>
                  </PrimaryButton>
                </Link>
              </>
            ) : (
              <>
                <Link to="/login">
                  <SecondaryButton size="sm">{t.nav.login}</SecondaryButton>
                </Link>
                <Link to="/register">
                  <PrimaryButton size="sm">
                    <ShieldCheck className="h-4 w-4" strokeWidth={2.1} />
                    <span>{t.nav.startFreeTrial || 'Start Free Trial'}</span>
                  </PrimaryButton>
                </Link>
              </>
            )}
          </div>

          {/* Mobile quick controls + hamburger */}
          <div className="flex lg:hidden items-center gap-2">
            {isAuthenticated && (
              <Link
                to="/wallet"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--primary)]"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>{wallet?.balance ?? 0}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={t.nav.toggleMenu}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 text-[var(--text-primary)] hover:border-[var(--primary)]/40 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu (No LanguageSelector in mobile Navbar) */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[var(--border)] px-4 pb-5 pt-3">
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--primary)]/12 text-[var(--primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-col gap-3">
              {isAuthenticated ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    <PrimaryButton className="w-full" size="md">
                      {t.nav.dashboard || 'Dashboard'}
                    </PrimaryButton>
                  </Link>
                  <SecondaryButton
                    className="w-full"
                    size="md"
                    onClick={handleLogout}
                  >
                    {t.nav.logout || 'Log Out'}
                  </SecondaryButton>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <SecondaryButton className="w-full" size="md">
                      {t.nav.login}
                    </SecondaryButton>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <PrimaryButton className="w-full" size="md">
                      {t.nav.startFreeTrial || 'Start Free Trial'}
                    </PrimaryButton>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
