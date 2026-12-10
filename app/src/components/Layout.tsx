import type React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Eye,
  Languages,
  LayoutDashboard,
  Settings,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EyePulseLogo } from './EyePulseLogo';

export function Layout({ children }: { children: React.ReactNode }) {
  const { language, toggleLanguage, t, isOnline, offlineCacheState } = useApp();
  const location = useLocation();
  const isCaptureScreen = location.pathname === '/capture';

  if (isCaptureScreen) {
    return (
      <div className="min-h-screen bg-camera text-white">
        <main className="mx-auto min-h-screen w-full max-w-3xl">{children}</main>
      </div>
    );
  }

  const navItems = [
    { to: '/', label: t.nav.dashboard, icon: LayoutDashboard, end: true },
    { to: '/details', label: t.nav.screen, icon: Eye, end: false },
    { to: '/referrals', label: t.nav.referrals, icon: ClipboardList, end: false },
    { to: '/history', label: t.nav.history, icon: Clock, end: false },
    { to: '/settings', label: t.nav.settings, icon: Settings, end: false },
  ] as const;

  const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-teal-soft text-teal-dark shadow-sm'
        : 'text-muted hover:bg-surface hover:text-ink'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
      isActive ? 'bg-teal-soft text-teal-dark' : 'text-muted hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen bg-surface text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-border bg-white p-5 md:flex">
        <div className="space-y-6">
          <NavLink to="/" className="flex items-center gap-3 rounded-xl">
            <EyePulseLogo className="h-10 w-10 text-teal" />
            <div>
              <span className="block text-lg font-bold tracking-tight text-ink">
                {t.appName}
              </span>
              <span className="block text-xs font-medium text-muted">
                {t.appSubtitle}
              </span>
            </div>
          </NavLink>

          <nav aria-label="Sidebar navigation" className="space-y-1.5">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={sidebarLinkClass}>
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          {offlineCacheState === 'ready' && (
            <div className="inline-flex items-center gap-2 rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-teal-dark">
              <span className="h-2 w-2 rounded-full bg-mint" aria-hidden="true" />
              <span>{t.status.offlineReady}</span>
            </div>
          )}
          <p className="text-xs leading-relaxed text-muted">
            {t.sidebarDisclaimer}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 md:px-6">
            <NavLink
              to="/"
              className="flex items-center gap-2.5 rounded-xl text-ink md:hidden"
            >
              <EyePulseLogo className="h-9 w-9 text-teal" />
              <span className="text-lg font-bold tracking-tight">{t.appName}</span>
            </NavLink>

            <div className="hidden md:block" />

            <div className="flex items-center gap-2">
              {!isOnline && (
                <span
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-semibold text-ink"
                  aria-live="polite"
                >
                  <WifiOff className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                  <span>{t.status.offline}</span>
                </span>
              )}

              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-ink shadow-sm transition-all duration-200 hover:bg-surface active:scale-95"
                aria-label={language === 'en' ? 'Switch to Hindi' : 'Switch to English'}
              >
                <Languages className="h-4 w-4 text-teal" aria-hidden="true" />
                <span>{language === 'en' ? 'हिन्दी' : 'EN'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 md:px-6 md:py-7">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Primary navigation"
          className="sticky bottom-0 z-20 border-t border-border bg-white/95 px-2 py-2 backdrop-blur-sm md:hidden"
        >
          <div className="mx-auto flex max-w-md items-center justify-between gap-1">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={mobileLinkClass}>
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
