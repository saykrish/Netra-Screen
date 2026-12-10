import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Eye,
  Languages,
  Trash2,
  Wifi,
} from 'lucide-react';
import { Button } from '../components/Button';
import { USE_MOCK_MODEL } from '../config/modelFlag';
import { useApp } from '../context/AppContext';
import { getModelConfig } from '../services/inference';
import type { ModelConfig } from '../types/screening';

export function SettingsPage() {
  const {
    language,
    setLanguage,
    t,
    offlineCacheState,
    referrals,
    clearAllReferrals,
  } = useApp();

  const [config, setConfig] = useState<ModelConfig | null>(null);
  const [configError, setConfigError] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    void getModelConfig()
      .then((c) => {
        setConfig(c);
        setConfigError(false);
      })
      .catch(() => {
        setConfig(null);
        setConfigError(true);
      });
  }, []);

  const metrics = config?.metrics;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-ink">
        {t.settings.title}
      </h1>

      {/* Language Preference */}
      <section className="space-y-3 rounded-3xl border border-border bg-white p-5 shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark">
            <Languages className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-ink">{t.settings.languageTitle}</h2>
            <p className="text-xs text-muted">{t.settings.languageSub}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`min-h-12 rounded-2xl border px-4 py-3 text-base font-bold transition-all duration-200 ${
              language === 'en'
                ? 'border-teal bg-teal text-white shadow-sm'
                : 'border-border bg-surface text-ink hover:bg-surface-alt'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`min-h-12 rounded-2xl border px-4 py-3 text-base font-bold transition-all duration-200 ${
              language === 'hi'
                ? 'border-teal bg-teal text-white shadow-sm'
                : 'border-border bg-surface text-ink hover:bg-surface-alt'
            }`}
          >
            हिन्दी (Hindi)
          </button>
        </div>
      </section>

      {/* Offline & Device Data */}
      <section className="space-y-4 rounded-3xl border border-border bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-mint-soft text-teal-dark">
              <Wifi className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold text-ink">{t.settings.offlineTitle}</h2>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              offlineCacheState === 'ready'
                ? 'bg-mint-soft text-teal-dark'
                : 'bg-surface-alt text-muted'
            }`}
          >
            {offlineCacheState === 'ready'
              ? t.status.offlineReady
              : t.settings.offlineNotReady}
          </span>
        </div>

        <div className="border-t border-border pt-4">
          <Button
            variant="outline"
            fullWidth
            disabled={referrals.length === 0}
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
            <span>{t.settings.clearAllBtn}</span>
          </Button>
        </div>

        {confirmClear && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-clear-title"
            className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-ink"
          >
            <h3 id="settings-clear-title" className="text-base font-bold">
              {t.settings.confirmClearTitle}
            </h3>
            <p className="text-sm text-muted">{t.settings.confirmClearBody}</p>
            <div className="flex gap-3">
              <Button
                variant="danger"
                onClick={() => {
                  void clearAllReferrals();
                  setConfirmClear(false);
                }}
              >
                {t.settings.confirmYes}
              </Button>
              <Button variant="secondary" onClick={() => setConfirmClear(false)}>
                {t.settings.cancel}
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* About & Model Metrics */}
      <section className="space-y-3 rounded-3xl border border-border bg-white p-5 shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-soft text-blue">
            <Eye className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-ink">{t.settings.aboutTitle}</h2>
        </div>
        <p className="text-base text-ink">{t.settings.howBody}</p>
      </section>

      <section className="space-y-2.5 rounded-3xl border border-border bg-white p-5 shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-warning-soft text-warning">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-ink">{t.settings.limitsTitle}</h2>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-base text-ink">
          {t.settings.limitsList.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-3xl border border-border bg-white p-5 shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-ink">{t.settings.metricsTitle}</h2>
        </div>

        {!USE_MOCK_MODEL && configError ? (
          <p className="rounded-2xl bg-danger-soft p-4 text-sm font-semibold text-danger">
            {t.settings.configErrorNotice}
          </p>
        ) : USE_MOCK_MODEL || !metrics ? (
          <p className="rounded-2xl bg-surface p-4 text-sm font-semibold text-ink">
            {t.settings.metricsMockNotice}
          </p>
        ) : (
          <dl className="grid grid-cols-1 gap-2.5 text-base sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-3">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.dataset}
              </dt>
              <dd className="font-bold text-ink">{metrics.datasetName}</dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.split}
              </dt>
              <dd className="font-bold text-ink">{metrics.splitInfo}</dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.sensitivity}
              </dt>
              <dd className="font-bold text-ink">
                {(metrics.sensitivity * 100).toFixed(1)}%
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.specificity}
              </dt>
              <dd className="font-bold text-ink">
                {(metrics.specificity * 100).toFixed(1)}%
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.auc}
              </dt>
              <dd className="font-bold text-ink">{metrics.auc.toFixed(3)}</dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.accuracy}
              </dt>
              <dd className="font-bold text-ink">
                {(metrics.accuracy * 100).toFixed(1)}%
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-3 sm:col-span-2">
              <dt className="text-xs font-semibold text-muted">
                {t.settings.metricsFields.confusionMatrix}
              </dt>
              <dd className="font-bold text-ink">
                {metrics.confusionMatrix.tn} / {metrics.confusionMatrix.fp} /{' '}
                {metrics.confusionMatrix.fn} / {metrics.confusionMatrix.tp}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <p className="pt-1 text-center text-sm font-medium text-muted">
        {t.settings.deviceDataLine}
      </p>
    </div>
  );
}
