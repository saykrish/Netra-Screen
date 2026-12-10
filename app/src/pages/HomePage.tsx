import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '../components/Button';
import { EyePulseLogo } from '../components/EyePulseLogo';
import { useApp } from '../context/AppContext';

export function HomePage() {
  const { t, resetSession, referrals } = useApp();
  const navigate = useNavigate();

  const totalScreened = referrals.length;
  const highRiskCount = useMemo(
    () => referrals.filter((r) => r.risk === 'higher').length,
    [referrals],
  );
  const recentActivity = useMemo(
    () =>
      [...referrals]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4),
    [referrals],
  );

  const handleStart = () => {
    resetSession();
    navigate('/details');
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal via-teal-dark to-blue p-6 text-white shadow-elevated md:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              <EyePulseLogo className="h-7 w-7 text-white" />
              <span className="text-sm font-semibold">{t.appName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              {t.dashboard.title}
            </h1>
            <p className="max-w-lg text-base text-white/90">
              {t.dashboard.subtitle}
            </p>
          </div>

          <Button
            variant="white"
            onClick={handleStart}
            className="min-h-[54px] shrink-0 px-7 text-base"
          >
            <span>{t.dashboard.startScreening}</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      </section>

      {/* Real KPI Cards */}
      <section aria-label="Screening summary" className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => navigate('/history')}
          className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 text-left shadow-card transition-all duration-200 hover:border-teal/40 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-muted">
              {t.dashboard.totalScreened}
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-soft text-blue">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-ink">
            {totalScreened}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/referrals')}
          className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 text-left shadow-card transition-all duration-200 hover:border-danger/40 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-muted">
              {t.dashboard.highRiskCases}
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger-soft text-danger">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-danger">
            {highRiskCount}
          </p>
        </button>
      </section>

      {/* Recent Activity */}
      <section className="rounded-3xl border border-border bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold text-ink">
              {t.dashboard.recentActivity}
            </h2>
          </div>

          {recentActivity.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="inline-flex min-h-12 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-teal-dark hover:bg-teal-soft"
            >
              <span>{t.dashboard.viewAll}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentActivity.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
            <p className="text-base font-bold text-ink">{t.dashboard.emptyTitle}</p>
            <p className="mt-1 text-sm text-muted">{t.dashboard.emptyBody}</p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {recentActivity.map((item) => {
              const isHigher = item.risk === 'higher';
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isHigher
                          ? 'bg-danger-soft text-danger'
                          : 'bg-mint-soft text-teal-dark'
                      }`}
                    >
                      {isHigher ? (
                        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-ink">
                        {item.nameOrId}
                      </p>
                      <p className="text-xs text-muted">
                        {item.ageValue}{' '}
                        {item.ageUnit === 'months'
                          ? t.referrals.ageMonthsSuffix
                          : t.referrals.ageYearsSuffix}
                        {item.village ? ` • ${item.village}` : ''} •{' '}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      isHigher
                        ? 'bg-danger-soft text-danger'
                        : 'bg-mint-soft text-teal-dark'
                    }`}
                  >
                    {t.referrals.riskLabels[item.risk]}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Preliminary Screening Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue/20 bg-blue-soft/60 p-4 text-ink">
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-blue"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-ink">{t.dashboard.disclaimerBanner}</p>
      </div>
    </div>
  );
}
