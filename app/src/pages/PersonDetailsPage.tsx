import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Camera } from 'lucide-react';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import type { AgeUnit } from '../types/screening';

export function PersonDetailsPage() {
  const { t, session, setPerson } = useApp();
  const navigate = useNavigate();

  const [nameOrId, setNameOrId] = useState(session.person?.nameOrId ?? '');
  const [ageRaw, setAgeRaw] = useState(
    session.person ? String(session.person.ageValue) : '',
  );
  const [ageUnit, setAgeUnit] = useState<AgeUnit>(
    session.person?.ageUnit ?? 'months',
  );
  const [village, setVillage] = useState(session.person?.village ?? '');
  const [consentGiven, setConsentGiven] = useState(
    session.person?.consentGiven ?? false,
  );
  const [errors, setErrors] = useState<{
    name?: string;
    age?: string;
    consent?: string;
  }>({});

  const parsedAge = Number(ageRaw);
  const hasNumericAge = ageRaw.trim() !== '' && Number.isFinite(parsedAge);
  const ageMonths = hasNumericAge
    ? ageUnit === 'years'
      ? parsedAge * 12
      : parsedAge
    : null;

  const isAgeOutOfTrainingRange =
    ageMonths !== null && ageMonths > 0 && (ageMonths < 6 || ageMonths > 59);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: { name?: string; age?: string; consent?: string } = {};

    if (!nameOrId.trim()) {
      nextErrors.name = t.details.errors.nameRequired;
    }

    if (!hasNumericAge) {
      nextErrors.age = t.details.errors.ageRequired;
    } else if (ageMonths === null || ageMonths < 1 || ageMonths > 120 * 12) {
      nextErrors.age = t.details.errors.ageInvalid;
    }

    if (!consentGiven) {
      nextErrors.consent = t.details.errors.consentRequired;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || ageMonths === null) {
      return;
    }

    setPerson({
      nameOrId: nameOrId.trim(),
      ageValue: parsedAge,
      ageUnit,
      ageMonths: Math.round(ageMonths),
      village: village.trim(),
      consentGiven: true,
    });
    navigate('/capture');
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <nav
        aria-label="Screening progress"
        className="rounded-2xl border border-border bg-white px-3 py-3 shadow-sm sm:px-4"
      >
        <ol className="flex items-center justify-between gap-1.5 text-xs font-semibold sm:gap-2 sm:text-sm">
          {t.details.steps.map((label, idx) => {
            const active = idx === 0;
            return (
              <li key={label} className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold sm:h-7 sm:w-7 ${
                    active
                      ? 'bg-teal text-white'
                      : 'bg-surface-alt text-muted'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className={`truncate ${active ? 'font-bold text-ink' : 'text-muted'}`}>
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight text-ink">
        {t.details.title}
      </h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-4 rounded-3xl border border-border bg-white p-5 shadow-card">
          <div>
            <label htmlFor="person-name" className="block text-sm font-bold text-ink">
              {t.details.nameLabel}
            </label>
            <input
              id="person-name"
              type="text"
              value={nameOrId}
              onChange={(e) => setNameOrId(e.target.value)}
              placeholder={t.details.namePlaceholder}
              className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-border bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70"
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && (
              <p role="alert" className="mt-1.5 text-sm font-semibold text-danger">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="person-age" className="block text-sm font-bold text-ink">
              {t.details.ageLabel}
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="person-age"
                type="number"
                inputMode="decimal"
                min={1}
                step="any"
                value={ageRaw}
                onChange={(e) => setAgeRaw(e.target.value)}
                placeholder={t.details.agePlaceholder}
                className="min-h-[52px] flex-1 rounded-2xl border border-border bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70"
                aria-invalid={Boolean(errors.age)}
              />
              <div
                role="group"
                aria-label="Age unit"
                className="grid grid-cols-2 rounded-2xl border border-border bg-surface-alt p-1 sm:w-52"
              >
                <button
                  type="button"
                  onClick={() => setAgeUnit('months')}
                  className={`min-h-12 rounded-xl px-3 py-2 text-sm font-bold transition-all duration-200 ${
                    ageUnit === 'months'
                      ? 'bg-teal text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {t.details.months}
                </button>
                <button
                  type="button"
                  onClick={() => setAgeUnit('years')}
                  className={`min-h-12 rounded-xl px-3 py-2 text-sm font-bold transition-all duration-200 ${
                    ageUnit === 'years'
                      ? 'bg-teal text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {t.details.years}
                </button>
              </div>
            </div>
            {errors.age && (
              <p role="alert" className="mt-1 text-sm font-semibold text-danger">
                {errors.age}
              </p>
            )}

            {isAgeOutOfTrainingRange && (
              <div
                role="status"
                className="mt-2 flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning-soft p-3.5 text-ink"
              >
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div className="space-y-0.5 text-sm">
                  <p className="font-bold text-warning">
                    {t.details.ageOutOfRangeTitle}
                  </p>
                  <p className="text-ink">{t.details.ageOutOfRangeBody}</p>
                </div>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="person-village" className="block text-sm font-bold text-ink">
              {t.details.villageLabel}
            </label>
            <input
              id="person-village"
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder={t.details.villagePlaceholder}
              className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-border bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70"
            />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-1 h-6 w-6 shrink-0 rounded accent-teal"
              />
              <span className="text-sm font-medium text-ink">{t.details.consentLabel}</span>
            </label>
            {errors.consent && (
              <p role="alert" className="mt-2 text-sm font-semibold text-danger">
                {errors.consent}
              </p>
            )}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          className="min-h-[54px] shadow-elevated"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
          <span>{t.details.continueBtn}</span>
        </Button>
      </form>
    </div>
  );
}
