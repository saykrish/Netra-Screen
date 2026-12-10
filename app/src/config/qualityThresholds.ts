export interface QualityThresholds {
  /** Minimum variance of Laplacian on grayscale box-resampled cropped guide region. */
  minLaplacianVariance: number;
  /** Minimum mean luminance (0..255). */
  minMeanBrightness: number;
  /** Maximum mean luminance (0..255) before considered overexposed. */
  maxMeanBrightness: number;
  /** Maximum fraction of near-saturated pixels (luminance >= 245) allowed for glare. */
  maxGlareRatio: number;
  /** Minimum fraction of pixels exhibiting pink/red conjunctiva-like color balance. */
  minPinkRedRatio: number;
}

/**
 * Calibrated against 202 clinical conjunctiva photos in data/sample_images/
 * (min BOX Laplacian variance = 17.16, min pink ratio = 0.096).
 */
export const QUALITY_THRESHOLDS: QualityThresholds = {
  minLaplacianVariance: 17,
  minMeanBrightness: 45,
  maxMeanBrightness: 225,
  maxGlareRatio: 0.18,
  minPinkRedRatio: 0.08,
};
