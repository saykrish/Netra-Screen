import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';

type RiskFilter = 'all' | 'higher' | 'low';

export function HistoryPage() {
  const { t, referrals, deleteReferral, storageError } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const chronological = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...referrals]
      .filter((r) => {
        if (riskFilter !== 'all' && r.risk !== riskFilter) {
          return false;
        }
        if (!query) {
          return true;
        }
        return (
          r.nameOrId.toLowerCase().includes(query) ||
          r.village.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [referrals, riskFilter, search]);

  const filters: readonly [RiskFilter, string][] = [
    ['all', t.history.filterAll],
    ['higher', t.history.filterHigher],
    ['low', t.history.filterLow],
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {t.history.title}
        </h1>
        <p className="text-sm text-muted">{t.history.subtitle}</p>
      </div>

      {storageError && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-soft p-4 text-danger"
        >
          <p className="font-bold">{t.referrals.storageErrorTitle}</p>
          <p className="text-sm">{storageError}</p>
        </div>
      )}

      <div className="space-y-3 rounded-3xl border border-border bg-white p-4 shadow-card">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-3.5 left-4 h-5 w-5 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            aria-label={t.history.searchPlaceholder}
            className="min-h-12 w-full rounded-2xl border border-border bg-surface py-2.5 pr-4 pl-11 text-base text-ink placeholder:text-muted/70"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRiskFilter(key)}
              className={`min-h-12 rounded-full border px-4 py-2 text-sm font-bold transition-all duration-200 active:scale-95 ${
                riskFilter === key
                  ? 'border-teal bg-teal text-white shadow-sm'
                  : 'border-border bg-surface text-ink hover:bg-surface-alt'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {chronological.length === 0 ? (
        <div className="space-y-4 rounded-3xl border border-border bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-soft text-blue">
            <Clock className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink">{t.history.emptyTitle}</h2>
            <p className="text-base text-muted">{t.history.emptyBody}</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/details')}>
            {t.referrals.startScreeningBtn}
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {chronological.map((item) => {
            const isHigher = item.risk === 'higher';
            const isDeleting = pendingDeleteId === item.id;
            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-3xl border border-border bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.nameOrId}
                      className="h-14 w-16 shrink-0 rounded-2xl border border-border bg-surface object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface text-xs font-bold text-muted">
                      ID
                    </div>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isHigher
                            ? 'bg-danger-soft text-danger'
                            : 'bg-mint-soft text-teal-dark'
                        }`}
                      >
                        {isHigher ? (
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{t.referrals.riskLabels[item.risk]}</span>
                      </span>
                      <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-semibold text-muted">
                        {t.referrals.statusLabels[item.status]}
                      </span>
                    </div>

                    <p className="truncate text-base font-bold text-ink">
                      {item.nameOrId}
                    </p>
                    <p className="text-xs text-muted">
                      {item.ageValue}{' '}
                      {item.ageUnit === 'months'
                        ? t.referrals.ageMonthsSuffix
                        : t.referrals.ageYearsSuffix}
                      {item.village ? ` • ${item.village}` : ''} •{' '}
                      {t.referrals.scorePrefix}: {item.score.toFixed(2)} •{' '}
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {isDeleting ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="danger"
                      onClick={() => {
                        if (item.id !== undefined) {
                          void deleteReferral(item.id);
                        }
                        setPendingDeleteId(null);
                      }}
                    >
                      {t.referrals.deleteBtn}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setPendingDeleteId(null)}
                    >
                      {t.settings.cancel}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => setPendingDeleteId(item.id ?? null)}
                    className="shrink-0"
                  >
                    <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                    <span>{t.referrals.deleteBtn}</span>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
