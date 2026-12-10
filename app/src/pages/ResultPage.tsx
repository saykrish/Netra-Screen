import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Database,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { playHindiClip, stopActiveAudio } from '../services/audioPlayer';

function ScoreRing({
  score,
  isHigherRisk,
  label,
}: {
  score: number;
  isHigherRisk: boolean;
  label: string;
}) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, score));
  const targetOffset = circumference * (1 - clamped);
  const [dashOffset, setDashOffset] = useState(circumference);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setDashOffset(targetOffset);
    });
    return () => cancelAnimationFrame(id);
  }, [targetOffset]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-surface-alt"
          />
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={`transition-[stroke-dashoffset] duration-700 ease-out ${
              isHigherRisk ? 'text-danger' : 'text-teal'
            }`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold text-ink">{score.toFixed(2)}</span>
        </div>
      </div>
      <span className="mt-1.5 text-sm font-bold text-ink">{label}</span>
    </div>
  );
}

export function ResultPage() {
  const { t, session, markSaved, addReferral, resetSession } = useApp();
  const navigate = useNavigate();

  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [audioMsg, setAudioMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopActiveAudio();
    };
  }, []);

  if (!session.person || !session.prediction || !session.croppedPhotoDataUrl) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-3xl border border-border bg-white p-6 text-ink shadow-card">
        <h1 className="text-xl font-bold">{t.result.noResultTitle}</h1>
        <p className="text-base text-muted">{t.result.noResultBody}</p>
        <Button variant="primary" onClick={() => navigate('/details')}>
          {t.result.startNewBtn}
        </Button>
      </div>
    );
  }

  const { person, prediction, croppedPhotoDataUrl, thumbnailDataUrl, savedRecordId } =
    session;
  const isHigherRisk = prediction.risk === 'higher';

  const handlePlayAudio = () => {
    setAudioMsg(t.result.audioPlaying);
    void playHindiClip(isHigherRisk ? 'high_risk' : 'low_risk', {
      onEnded: () => setAudioMsg(null),
      onError: () => setAudioMsg(t.result.audioError),
    });
  };

  const handleSave = async () => {
    if (savedRecordId !== null || isSaving) {
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      const id = await addReferral({
        nameOrId: person.nameOrId,
        ageValue: person.ageValue,
        ageUnit: person.ageUnit,
        ageMonths: person.ageMonths,
        village: person.village,
        createdAt: new Date().toISOString(),
        score: prediction.score,
        risk: prediction.risk,
        status: 'Pending',
        thumbnailDataUrl: thumbnailDataUrl ?? croppedPhotoDataUrl,
        isMock: prediction.isMock,
        embeddingB64: prediction.embeddingB64,
        erythemaIndex: prediction.erythemaIndex,
        matchedReferenceId: prediction.topMatches?.[0]?.id,
      });
      markSaved(id);
    } catch {
      setSaveError(t.result.saveError);
    } finally {
      setIsSaving(false);
    }
  };

  const handleNextPerson = () => {
    resetSession();
    navigate('/details');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section
        aria-live="polite"
        className={`rounded-3xl p-6 text-white shadow-elevated ${
          isHigherRisk
            ? 'bg-gradient-to-br from-danger to-danger-dark'
            : 'bg-gradient-to-br from-teal to-blue'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              {isHigherRisk ? (
                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-7 w-7" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                {t.result.title}
              </p>
              <h1 className="text-2xl font-bold tracking-tight">
                {isHigherRisk ? t.result.riskHigherLabel : t.result.riskLowLabel}
              </h1>
            </div>
          </div>

          {prediction.isMock && (
            <span className="self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
              {t.demoChip}
            </span>
          )}
        </div>

        <p className="mt-4 text-sm font-medium text-white/95">
          {person.nameOrId} • {person.ageValue}{' '}
          {person.ageUnit === 'months' ? t.details.months : t.details.years}
          {person.village ? ` • ${person.village}` : ''}
        </p>
      </section>

      <section className="grid grid-cols-1 items-center gap-4 rounded-3xl border border-border bg-white p-5 shadow-card sm:grid-cols-2">
        <div className="flex flex-col items-center justify-center">
          <ScoreRing
            score={prediction.score}
            isHigherRisk={isHigherRisk}
            label={t.result.scoreRingLabel}
          />
          <p className="mt-1 text-xs font-semibold text-muted">
            {t.result.thresholdLabel}: {prediction.threshold.toFixed(2)}
            {prediction.erythemaIndex !== undefined
              ? ` • ${t.result.erythemaLabel}: ${prediction.erythemaIndex.toFixed(1)}`
              : ''}
          </p>
        </div>

        <img
          src={croppedPhotoDataUrl}
          alt={t.result.capturedPhotoAlt}
          className="mx-auto max-h-40 w-full rounded-2xl border border-border bg-surface object-contain"
        />
      </section>

      {prediction.topMatches && prediction.topMatches.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-border bg-white p-5 shadow-card">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-soft text-blue">
              <Database className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">{t.result.matchesTitle}</h2>
              <p className="text-xs text-muted">{t.result.matchesSub}</p>
            </div>
          </div>

          <ul className="space-y-2">
            {prediction.topMatches.map((match) => (
              <li
                key={`${match.source}-${match.id}`}
                className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-ink">{match.id}</p>
                  <p className="text-xs text-muted">
                    {match.source === 'local_db'
                      ? t.result.sourceSaved
                      : t.result.sourceReference}{' '}
                    • {match.cohort}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-teal-soft px-2.5 py-1 text-xs font-bold text-teal-dark">
                  {Math.round(match.similarity * 100)}% {t.result.similarityLabel}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2.5 rounded-3xl border border-border bg-white p-5 shadow-card">
        <h2 className="text-base font-bold text-ink">{t.result.nextStepTitle}</h2>
        <p className="text-base text-ink">
          {isHigherRisk ? t.result.higherRiskAdvice : t.result.lowRiskAdvice}
        </p>
        <p className="rounded-xl bg-warning-soft px-3.5 py-2.5 text-sm font-bold text-warning">
          {t.result.screeningOnlyNotice}
        </p>
      </section>

      <div className="space-y-3">
        <Button
          variant="tonal"
          fullWidth
          onClick={handlePlayAudio}
          className="min-h-[54px] text-base"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
          <span>
            {isHigherRisk ? t.result.audioBtnHigher : t.result.audioBtnLow}
          </span>
        </Button>
        {audioMsg && (
          <p role="status" className="text-center text-sm font-semibold text-muted">
            {audioMsg}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            variant="primary"
            fullWidth
            disabled={savedRecordId !== null || isSaving}
            onClick={() => void handleSave()}
            className="min-h-[52px]"
          >
            <BookmarkCheck className="h-5 w-5" aria-hidden="true" />
            <span>
              {savedRecordId !== null ? t.result.savedBtn : t.result.saveBtn}
            </span>
          </Button>
          <Button
            variant="secondary"
            fullWidth
            onClick={handleNextPerson}
            className="min-h-[52px]"
          >
            <span>{t.result.nextPersonBtn}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {saveError && (
          <p role="alert" className="text-center text-sm font-bold text-danger">
            {saveError}
          </p>
        )}
      </div>
    </div>
  );
}
