import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ClipboardList,
  Download,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { buildReferralsCsv } from '../services/csvExport';
import { sortReferrals } from '../services/referralsDb';
import type { ReferralStatus } from '../types/screening';

type FilterMode = 'all' | ReferralStatus;

export function ReferralListPage() {
  const {
    t,
    referrals,
    updateReferralStatus,
    deleteReferral,
    storageError,
  } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const prioritized = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = referrals.filter((r) => {
      if (filter !== 'all' && r.status !== filter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        r.nameOrId.toLowerCase().includes(query) ||
        r.village.toLowerCase().includes(query)
      );
    });
    return sortReferrals(filtered);
  }, [referrals, filter, search]);

  const handleExportCsv = () => {
    const csv = buildReferralsCsv(prioritized);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `netrascreen-referrals-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filterButtons: readonly [FilterMode, string][] = [
    ['all', t.referrals.filterAll],
    ['Pending', t.referrals.statusLabels.Pending],
    ['Referred', t.referrals.statusLabels.Referred],
    ['Tested', t.referrals.statusLabels.Tested],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {t.referrals.title}
          </h1>
          <p className="text-sm text-muted">{t.referrals.subtitle}</p>
        </div>

        <Button
          variant="tonal"
          onClick={handleExportCsv}
          disabled={prioritized.length === 0}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{t.referrals.exportCsv}</span>
        </Button>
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
            placeholder={t.referrals.searchPlaceholder}
            aria-label={t.referrals.searchPlaceholder}
            className="min-h-12 w-full rounded-2xl border border-border bg-surface py-2.5 pr-4 pl-11 text-base text-ink placeholder:text-muted/70"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filterButtons.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-12 rounded-full border px-4 py-2 text-sm font-bold transition-all duration-200 active:scale-95 ${
                filter === key
                  ? 'border-teal bg-teal text-white shadow-sm'
                  : 'border-border bg-surface text-ink hover:bg-surface-alt'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {prioritized.length === 0 ? (
        <div className="space-y-4 rounded-3xl border border-border bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark">
            <ClipboardList className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink">{t.referrals.emptyTitle}</h2>
            <p className="text-base text-muted">{t.referrals.emptyBody}</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/details')}>
            {t.referrals.startScreeningBtn}
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {prioritized.map((item) => {
            const isHigher = item.risk === 'higher';
            const isDeleting = pendingDeleteId === item.id;
            return (
              <li
                key={item.id}
                className="rounded-3xl border border-border bg-white p-4 shadow-card"
              >
                <div className="flex items-start gap-3.5">
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.nameOrId}
                      className="h-16 w-20 shrink-0 rounded-2xl border border-border bg-surface object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface text-xs font-bold text-muted">
                      ID
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isHigher
                            ? 'bg-danger text-white'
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

                      {item.isMock && (
                        <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-semibold text-muted">
                          {t.demoChip}
                        </span>
                      )}
                    </div>

                    <p className="truncate text-lg font-bold text-ink">
                      {item.nameOrId}
                    </p>
                    <p className="text-sm text-muted">
                      {item.ageValue}{' '}
                      {item.ageUnit === 'months'
                        ? t.referrals.ageMonthsSuffix
                        : t.referrals.ageYearsSuffix}
                      {item.village ? ` • ${item.village}` : ''} •{' '}
                      {t.referrals.scorePrefix}: {item.score.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <select
                    aria-label={`Status for ${item.nameOrId}`}
                    value={item.status}
                    onChange={(e) => {
                      if (item.id !== undefined) {
                        void updateReferralStatus(
                          item.id,
                          e.target.value as ReferralStatus,
                        );
                      }
                    }}
                    className="min-h-12 rounded-2xl border border-border bg-surface px-4 py-2 text-sm font-bold text-ink"
                  >
                    <option value="Pending">{t.referrals.statusLabels.Pending}</option>
                    <option value="Referred">{t.referrals.statusLabels.Referred}</option>
                    <option value="Tested">{t.referrals.statusLabels.Tested}</option>
                  </select>

                  {isDeleting ? (
                    <div className="flex items-center gap-2">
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
                    >
                      <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      <span>{t.referrals.deleteBtn}</span>
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
