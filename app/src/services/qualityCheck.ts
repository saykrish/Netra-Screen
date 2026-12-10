import { QUALITY_THRESHOLDS, type QualityThresholds } from '../config/qualityThresholds';
import type { QualityCheckResult, QualityIssueCode } from '../types/screening';

const ANALYSIS_WIDTH = 160;
const ANALYSIS_HEIGHT = 104;

/**
 * Downsamples an ImageData buffer using area/box averaging to canonical size
 * so blur and tissue metrics are consistent across mobile cameras and 12MP uploads
 * without nearest-neighbor aliasing.
 */
export function resampleImageData(
  source: ImageData,
  targetWidth = ANALYSIS_WIDTH,
  targetHeight = ANALYSIS_HEIGHT,
): ImageData {
  if (source.width === targetWidth && source.height === targetHeight) {
    return source;
  }

  const out = new Uint8ClampedArray(targetWidth * targetHeight * 4);
  const scaleX = source.width / targetWidth;
  const scaleY = source.height / targetHeight;

  for (let y = 0; y < targetHeight; y += 1) {
    const y0 = Math.floor(y * scaleY);
    const y1 = Math.min(source.height, Math.max(y0 + 1, Math.ceil((y + 1) * scaleY)));
    for (let x = 0; x < targetWidth; x += 1) {
      const x0 = Math.floor(x * scaleX);
      const x1 = Math.min(source.width, Math.max(x0 + 1, Math.ceil((x + 1) * scaleX)));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let count = 0;

      // Sample bounded grid inside each box to stay fast even on 4000x3000 photos
      const stepY = Math.max(1, Math.floor((y1 - y0) / 4));
      const stepX = Math.max(1, Math.floor((x1 - x0) / 4));

      for (let sy = y0; sy < y1; sy += stepY) {
        const rowOffset = sy * source.width;
        for (let sx = x0; sx < x1; sx += stepX) {
          const srcIdx = (rowOffset + sx) * 4;
          sumR += source.data[srcIdx];
          sumG += source.data[srcIdx + 1];
          sumB += source.data[srcIdx + 2];
          sumA += source.data[srcIdx + 3];
          count += 1;
        }
      }

      const dstIdx = (y * targetWidth + x) * 4;
      out[dstIdx] = Math.round(sumR / count);
      out[dstIdx + 1] = Math.round(sumG / count);
      out[dstIdx + 2] = Math.round(sumB / count);
      out[dstIdx + 3] = Math.round(sumA / count);
    }
  }

  return {
    data: out,
    width: targetWidth,
    height: targetHeight,
    colorSpace: source.colorSpace ?? 'srgb',
  } as ImageData;
}

/**
 * Evaluates blur (variance of 4-neighbor Laplacian), brightness, glare,
 * and pink/red conjunctival tissue coverage on the cropped guide region.
 */
export function evaluatePhotoQuality(
  croppedImageData: ImageData,
  thresholds: QualityThresholds = QUALITY_THRESHOLDS,
): QualityCheckResult {
  const sample = resampleImageData(croppedImageData);
  const { data, width, height } = sample;
  const pixelCount = width * height;

  const gray = new Float32Array(pixelCount);
  let sumLuminance = 0;
  let brightGlareCount = 0;
  let pinkRedCount = 0;

  for (let i = 0; i < pixelCount; i += 1) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    sumLuminance += lum;

    if (lum >= 245) {
      brightGlareCount += 1;
    }

    if (r >= 60 && r - g >= 12 && r - b >= 15) {
      pinkRedCount += 1;
    }
  }

  let lapSum = 0;
  let lapSqSum = 0;
  let interiorCount = 0;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const idx = y * width + x;
      const lap =
        gray[idx - width] +
        gray[idx + width] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      interiorCount += 1;
    }
  }

  const lapMean = interiorCount > 0 ? lapSum / interiorCount : 0;
  const laplacianVariance =
    interiorCount > 0 ? lapSqSum / interiorCount - lapMean * lapMean : 0;

  const meanBrightness = pixelCount > 0 ? sumLuminance / pixelCount : 0;
  const brightGlareRatio = pixelCount > 0 ? brightGlareCount / pixelCount : 0;
  const pinkRedRatio = pixelCount > 0 ? pinkRedCount / pixelCount : 0;

  const issues: QualityIssueCode[] = [];
  if (meanBrightness < thresholds.minMeanBrightness) {
    issues.push('too_dark');
  }
  if (
    meanBrightness > thresholds.maxMeanBrightness ||
    brightGlareRatio > thresholds.maxGlareRatio
  ) {
    issues.push('too_bright');
  }
  if (laplacianVariance < thresholds.minLaplacianVariance) {
    issues.push('blurry');
  }
  if (pinkRedRatio < thresholds.minPinkRedRatio) {
    issues.push('insufficient_tissue');
  }

  return {
    passed: issues.length === 0,
    issues,
    metrics: {
      laplacianVariance: Number(laplacianVariance.toFixed(2)),
      meanBrightness: Number(meanBrightness.toFixed(2)),
      brightGlareRatio: Number(brightGlareRatio.toFixed(4)),
      pinkRedRatio: Number(pinkRedRatio.toFixed(4)),
    },
  };
}
