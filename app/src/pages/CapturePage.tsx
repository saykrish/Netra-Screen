import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Languages,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import { Button } from '../components/Button';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';
import { playHindiClip, stopActiveAudio } from '../services/audioPlayer';
import { evaluatePhotoQuality } from '../services/qualityCheck';
import { screenWithQualityGate } from '../services/screeningPipeline';
import type { QualityCheckResult } from '../types/screening';

type CameraState = 'initializing' | 'ready' | 'denied' | 'unavailable';

export function CapturePage() {
  const { language, toggleLanguage, t, session, setScreeningOutcome } = useApp();
  const navigate = useNavigate();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<CameraState>('initializing');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [capturedImageData, setCapturedImageData] = useState<ImageData | null>(null);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [qualityResult, setQualityResult] = useState<QualityCheckResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retakeAudioMsg, setRetakeAudioMsg] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraState('initializing');
    setErrorMsg(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState('unavailable');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraState('ready');
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraState('denied');
      } else {
        setCameraState('unavailable');
      }
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!session.person) {
      return;
    }
    if (!previewDataUrl) {
      void startCamera();
    }
    return () => {
      stopCamera();
      stopActiveAudio();
    };
  }, [session.person, previewDataUrl, startCamera, stopCamera]);

  if (!session.person) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 text-ink shadow-card">
          <h1 className="text-xl font-bold">{t.capture.noDetailsTitle}</h1>
          <p className="text-base text-muted">{t.capture.noDetailsBody}</p>
          <Button variant="primary" fullWidth onClick={() => navigate('/details')}>
            {t.capture.goToDetails}
          </Button>
        </div>
      </div>
    );
  }

  const extractCenterGuideImage = (
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    displayedRect?: { width: number; height: number },
  ) => {
    let visibleX = 0;
    let visibleY = 0;
    let visibleW = srcW;
    let visibleH = srcH;

    if (displayedRect && displayedRect.width > 0 && displayedRect.height > 0) {
      const srcAspect = srcW / srcH;
      const boxAspect = displayedRect.width / displayedRect.height;
      if (srcAspect > boxAspect) {
        visibleW = Math.round(srcH * boxAspect);
        visibleX = Math.max(0, Math.round((srcW - visibleW) / 2));
      } else if (boxAspect > srcAspect) {
        visibleH = Math.round(srcW / boxAspect);
        visibleY = Math.max(0, Math.round((srcH - visibleH) / 2));
      }
    }

    const cropW = Math.max(1, Math.round(visibleW * 0.65));
    const cropH = Math.max(1, Math.round(visibleH * 0.42));
    const sx = Math.max(0, visibleX + Math.round((visibleW - cropW) / 2));
    const sy = Math.max(0, visibleY + Math.round((visibleH - cropH) / 2));

    const cropCanvas = document.createElement('canvas');
    const scaleDown = cropW > 960 ? 960 / cropW : 1;
    cropCanvas.width = Math.max(1, Math.round(cropW * scaleDown));
    cropCanvas.height = Math.max(1, Math.round(cropH * scaleDown));
    const cropCtx = cropCanvas.getContext('2d');
    if (!cropCtx) {
      throw new Error('Could not initialize canvas context');
    }
    cropCtx.drawImage(
      source,
      sx,
      sy,
      cropW,
      cropH,
      0,
      0,
      cropCanvas.width,
      cropCanvas.height,
    );

    const imageData = cropCtx.getImageData(
      0,
      0,
      cropCanvas.width,
      cropCanvas.height,
    );
    const quality = evaluatePhotoQuality(imageData);
    const fullPreviewUrl = cropCanvas.toDataURL('image/jpeg', 0.9);

    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 96;
    thumbCanvas.height = 72;
    const thumbCtx = thumbCanvas.getContext('2d');
    let thumbUrl = fullPreviewUrl;
    if (thumbCtx) {
      thumbCtx.drawImage(cropCanvas, 0, 0, 96, 72);
      thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.7);
    }

    setPreviewDataUrl(fullPreviewUrl);
    setThumbnailDataUrl(thumbUrl);
    setCapturedImageData(imageData);
    setQualityResult(quality);
    setRetakeAudioMsg(null);
    stopCamera();
  };

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }
    const rect = video.getBoundingClientRect();
    extractCenterGuideImage(video, video.videoWidth, video.videoHeight, {
      width: rect.width,
      height: rect.height,
    });
  };

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setErrorMsg(null);
    event.target.value = '';

    if (typeof createImageBitmap === 'function') {
      void createImageBitmap(file)
        .then((bitmap) => {
          try {
            extractCenterGuideImage(bitmap, bitmap.width, bitmap.height);
          } finally {
            bitmap.close();
          }
        })
        .catch(() => {
          setErrorMsg(t.capture.fileReadError);
        });
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        extractCenterGuideImage(img, img.naturalWidth, img.naturalHeight);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setErrorMsg(t.capture.fileReadError);
    };
    img.src = objectUrl;
  };

  const handleRetake = () => {
    stopActiveAudio();
    setPreviewDataUrl(null);
    setCapturedImageData(null);
    setThumbnailDataUrl(null);
    setQualityResult(null);
    setErrorMsg(null);
    setRetakeAudioMsg(null);
    setIsAnalyzing(false);
    setAnalysisStep(0);
  };

  const handlePlayRetakeAudio = () => {
    setRetakeAudioMsg(t.result.audioPlaying);
    void playHindiClip('retake', {
      onEnded: () => setRetakeAudioMsg(null),
      onError: () => setRetakeAudioMsg(t.result.audioError),
    });
  };

  const handleAnalyze = async () => {
    if (!capturedImageData || !previewDataUrl || !thumbnailDataUrl || isAnalyzing) {
      return;
    }
    setIsAnalyzing(true);
    setAnalysisStep(1);
    setErrorMsg(null);
    try {
      await new Promise((r) => setTimeout(r, 180));
      setAnalysisStep(2);
      const outcomePromise = screenWithQualityGate(capturedImageData);
      await new Promise((r) => setTimeout(r, 220));
      setAnalysisStep(3);
      const [outcome] = await Promise.all([
        outcomePromise,
        new Promise((r) => setTimeout(r, 220)),
      ]);
      if (!outcome.accepted) {
        setQualityResult(outcome.quality);
        setIsAnalyzing(false);
        setAnalysisStep(0);
        return;
      }
      stopCamera();
      setScreeningOutcome({
        croppedPhotoDataUrl: previewDataUrl,
        thumbnailDataUrl,
        prediction: outcome.prediction,
      });
      navigate('/result');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Screening failed');
      setIsAnalyzing(false);
      setAnalysisStep(0);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-camera text-white">
      <header className="z-10 flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            navigate('/details');
          }}
          className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/25 active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.capture.backBtn}</span>
        </button>

        <h1 className="text-base font-bold tracking-tight text-white">
          {t.capture.title}
        </h1>

        <button
          type="button"
          onClick={toggleLanguage}
          aria-label={language === 'en' ? 'Switch to Hindi' : 'Switch to English'}
          className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-sm font-bold text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/25 active:scale-95"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          <span>{language === 'en' ? 'हिन्दी' : 'EN'}</span>
        </button>
      </header>

      {!previewDataUrl ? (
        <>
          <div className="relative mx-4 flex-1 overflow-hidden rounded-3xl border border-white/15 bg-camera">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full min-h-[360px] w-full object-cover"
            />

            {(cameraState === 'ready' || cameraState === 'initializing') && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-5"
              >
                <svg
                  viewBox="0 0 320 140"
                  className="animate-eyelid-glow w-[76%] max-w-xs"
                  fill="none"
                >
                  <path
                    d="M16 42 C85 18, 235 18, 304 42 C258 116, 62 116, 16 42 Z"
                    stroke="#CCFBF1"
                    strokeWidth="3.5"
                    strokeDasharray="10 6"
                    fill="rgba(13,148,136,0.10)"
                  />
                </svg>
                {cameraState === 'initializing' && (
                  <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-camera/80 px-3.5 py-1.5 text-xs font-semibold text-teal-soft">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>{t.capture.openCameraBtn}…</span>
                  </span>
                )}
              </div>
            )}

            {(cameraState === 'denied' || cameraState === 'unavailable') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-camera/95 p-6 text-center">
                <div className="rounded-full bg-warning-soft p-3 text-warning">
                  <AlertTriangle className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-bold text-white">
                  {cameraState === 'denied'
                    ? t.capture.cameraDeniedTitle
                    : t.capture.cameraUnavailableTitle}
                </h2>
                <p className="max-w-sm text-sm text-white/80">
                  {cameraState === 'denied'
                    ? t.capture.cameraDeniedBody
                    : t.capture.cameraUnavailableBody}
                </p>
                <Button variant="tonal" onClick={() => void startCamera()}>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{t.capture.retryCameraBtn}</span>
                </Button>
              </div>
            )}
          </div>

          <div className="px-4 py-5">
            <p className="mb-4 text-center text-sm font-medium text-white/85">
              {t.capture.guideInstruction}
            </p>
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/35 bg-white/15 px-5 py-3 text-base font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/25 active:scale-[0.98]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{t.capture.uploadBtn}</span>
              </button>

              <button
                type="button"
                disabled={cameraState !== 'ready'}
                onClick={handleCapture}
                aria-label={t.capture.captureBtn}
                className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-teal/30 p-1.5 transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="h-full w-full rounded-full bg-white" />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="sr-only"
                aria-label={t.capture.uploadBtn}
              />
            </div>
          </div>
        </>
      ) : isAnalyzing ? (
        <div
          aria-live="polite"
          className="flex flex-1 flex-col items-center justify-center gap-6 px-5 pb-8"
        >
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border-2 border-teal bg-camera p-2 shadow-elevated">
            <img
              src={previewDataUrl}
              alt={t.result.capturedPhotoAlt}
              className="max-h-64 w-full rounded-2xl object-contain opacity-90"
            />
            <div
              aria-hidden="true"
              className="animate-scan-sweep pointer-events-none absolute inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-mint to-transparent shadow-[0_0_16px_#10B981]"
            />
          </div>

          <div className="w-full max-w-sm space-y-3 rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-teal-soft">
              <Sparkles className="h-5 w-5 animate-pulse" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">
                {t.capture.analyzingTitle}
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm">
              {t.capture.analysisSteps.map((stepLabel, idx) => {
                const stepNum = idx + 1;
                const done = analysisStep > stepNum;
                const active = analysisStep === stepNum;
                return (
                  <li
                    key={stepLabel}
                    className={`flex items-center gap-2.5 ${
                      done || active ? 'text-white font-semibold' : 'text-white/50'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-mint"
                        aria-hidden="true"
                      />
                    ) : active ? (
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin text-teal-soft"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border border-white/40" />
                    )}
                    <span>{stepLabel}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-4 px-4 pb-6">
          <div className="flex flex-1 items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-camera p-3">
            <img
              src={previewDataUrl}
              alt={t.result.capturedPhotoAlt}
              className="max-h-72 w-full rounded-2xl object-contain"
            />
          </div>

          {qualityResult && !qualityResult.passed ? (
            <section
              role="alert"
              aria-label={t.capture.qualityFailedTitle}
              className="animate-sheet-up space-y-4 rounded-t-3xl rounded-b-2xl border-t-4 border-warning bg-white p-5 text-ink shadow-sheet"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-warning-soft p-2.5 text-warning">
                  <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-lg font-bold text-ink">
                    {t.capture.qualityFailedTitle}
                  </h2>
                  <p className="text-sm font-semibold text-warning">
                    {TRANSLATIONS.hi.capture.qualityFailedTitle}
                  </p>
                </div>
              </div>

              <ul className="space-y-2.5 text-sm">
                {qualityResult.issues.map((issue) => (
                  <li
                    key={issue}
                    className="rounded-2xl border border-warning/25 bg-warning-soft p-3 text-ink"
                  >
                    <p className="font-bold">
                      {TRANSLATIONS.en.capture.qualityIssues[issue]}
                    </p>
                    <p className="mt-1 font-semibold text-warning">
                      {TRANSLATIONS.hi.capture.qualityIssues[issue]}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button variant="tonal" fullWidth onClick={handlePlayRetakeAudio}>
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                  <span>{t.capture.playRetakeAudio}</span>
                </Button>
                <Button variant="primary" fullWidth onClick={handleRetake}>
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                  <span>{t.capture.retakeBtn}</span>
                </Button>
              </div>
              {retakeAudioMsg && (
                <p className="text-center text-sm font-semibold text-muted">
                  {retakeAudioMsg}
                </p>
              )}
            </section>
          ) : (
            <div className="space-y-3 rounded-3xl bg-white p-5 text-ink shadow-card">
              {qualityResult?.passed && (
                <div
                  role="status"
                  className="flex items-center gap-2.5 rounded-2xl bg-mint-soft px-4 py-3 text-teal-dark"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="text-base font-bold">{t.capture.qualityPassed}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl bg-danger-soft p-3 text-sm font-semibold text-danger"
                >
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button variant="secondary" fullWidth onClick={handleRetake}>
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                  <span>{t.capture.retakeBtn}</span>
                </Button>
                {qualityResult?.passed && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => void handleAnalyze()}
                  >
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                    <span>{t.capture.analyzeBtn}</span>
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
