import { describe, expect, it, vi } from 'vitest';
import { evaluatePhotoQuality } from '../services/qualityCheck';
import { screenWithQualityGate } from '../services/screeningPipeline';

function makeImageData(
  width: number,
  height: number,
  pixelFn: (x: number, y: number) => [number, number, number],
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixelFn(x, y);
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  return { data, width, height, colorSpace: 'srgb' } as ImageData;
}

describe('Photo quality check', () => {
  it('accepts a sharp pink conjunctiva-like textured image', () => {
    // Alternating vascular-like pink/red stripes provide natural edge detail and pink coverage
    const good = makeImageData(160, 104, (x, y) => {
      const vein = (x + y * 2) % 6 < 2;
      return vein ? [175, 92, 95] : [208, 146, 148];
    });
    const result = evaluatePhotoQuality(good);
    expect(result.passed).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('rejects a blurry smooth image', () => {
    const blurry = makeImageData(160, 104, () => [195, 135, 138]);
    const result = evaluatePhotoQuality(blurry);
    expect(result.passed).toBe(false);
    expect(result.issues).toContain('blurry');
  });

  it('rejects a dark image', () => {
    const dark = makeImageData(160, 104, (x, y) =>
      (x + y) % 4 === 0 ? [35, 18, 18] : [18, 10, 10],
    );
    const result = evaluatePhotoQuality(dark);
    expect(result.passed).toBe(false);
    expect(result.issues).toContain('too_dark');
  });

  it('rejects an overexposed / glare image', () => {
    const glare = makeImageData(160, 104, (x, y) =>
      (x + y) % 3 === 0 ? [252, 250, 250] : [248, 240, 240],
    );
    const result = evaluatePhotoQuality(glare);
    expect(result.passed).toBe(false);
    expect(result.issues).toContain('too_bright');
  });

  it('rejects a sharp non-tissue blue/gray image', () => {
    const nonTissue = makeImageData(160, 104, (x, y) =>
      (x + y) % 4 < 2 ? [100, 140, 185] : [140, 175, 205],
    );
    const result = evaluatePhotoQuality(nonTissue);
    expect(result.passed).toBe(false);
    expect(result.issues).toContain('insufficient_tissue');
  });

  it('never invokes the model when quality check fails', async () => {
    const bad = makeImageData(160, 104, () => [20, 20, 20]);
    const inferSpy = vi.fn();

    const output = await screenWithQualityGate(bad, inferSpy);
    expect(output.accepted).toBe(false);
    expect(inferSpy).not.toHaveBeenCalled();
  });

  it('invokes the model when quality check passes', async () => {
    const good = makeImageData(160, 104, (x, y) =>
      (x + y * 2) % 6 < 2 ? [175, 92, 95] : [208, 146, 148],
    );
    const inferSpy = vi.fn().mockResolvedValue({
      score: 0.22,
      risk: 'low',
      threshold: 0.5,
      isMock: true,
    });

    const output = await screenWithQualityGate(good, inferSpy);
    expect(output.accepted).toBe(true);
    expect(inferSpy).toHaveBeenCalledTimes(1);
  });
});
