import type { QualityCheckResult, ScreeningPrediction } from '../types/screening';
import { runScreeningInference } from './inference';
import { evaluatePhotoQuality } from './qualityCheck';

export type ScreeningGateOutput =
  | {
      accepted: false;
      quality: QualityCheckResult;
      prediction: null;
    }
  | {
      accepted: true;
      quality: QualityCheckResult;
      prediction: ScreeningPrediction;
    };

/**
 * Enforces the quality gate before any model inference runs.
 * A failed photo must NEVER reach the model.
 */
export async function screenWithQualityGate(
  croppedImageData: ImageData,
  inferFn: (img: ImageData) => Promise<ScreeningPrediction> = runScreeningInference,
): Promise<ScreeningGateOutput> {
  const quality = evaluatePhotoQuality(croppedImageData);
  if (!quality.passed) {
    return {
      accepted: false,
      quality,
      prediction: null,
    };
  }

  const prediction = await inferFn(croppedImageData);
  return {
    accepted: true,
    quality,
    prediction,
  };
}
