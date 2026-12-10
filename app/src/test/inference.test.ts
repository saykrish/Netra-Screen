import { describe, expect, it } from 'vitest';
import {
  computeConjunctivaErythema,
  cosineSimilarity,
  decodeEmbeddingB64,
  encodeEmbeddingB64,
  imageDataToRgbTensorData,
  scoreFromReferenceMatches,
  type ReferenceIndexPayload,
} from '../services/inference';

function makeSolidImageData(r: number, g: number, b: number): ImageData {
  const data = new Uint8ClampedArray(16 * 16 * 4);
  for (let i = 0; i < 16 * 16; i += 1) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { data, width: 16, height: 16, colorSpace: 'srgb' } as ImageData;
}

describe('Reference Similarity & Tensor Packing', () => {
  it('roundtrips quantized int8 base64 embeddings and computes cosine similarity', () => {
    const raw = new Float32Array(576);
    raw[0] = 0.8;
    raw[1] = -0.6;
    const b64 = encodeEmbeddingB64(raw);
    const decoded = decodeEmbeddingB64(b64);
    expect(cosineSimilarity(raw, decoded)).toBeGreaterThan(0.999);
  });

  it('packs RGB and BGR channel orders accurately', () => {
    const img = {
      data: new Uint8ClampedArray([255, 100, 10, 255]),
      width: 1,
      height: 1,
      colorSpace: 'srgb',
    } as ImageData;

    const rgb = imageDataToRgbTensorData(img, 1, 1, 'RGB');
    expect(Array.from(rgb).map((v) => Number(v.toFixed(2)))).toEqual([1, 0.39, 0.04]);

    const bgr = imageDataToRgbTensorData(img, 1, 1, 'BGR');
    expect(Array.from(bgr).map((v) => Number(v.toFixed(2)))).toEqual([0.04, 0.39, 1]);
  });

  it('scores pale conjunctiva higher risk than healthy pink conjunctiva', () => {
    const mockIndex: ReferenceIndexPayload = {
      modelVersion: 'test',
      embeddingDim: 576,
      quantizationScale: 127,
      inputWidth: 224,
      inputHeight: 224,
      channelOrder: 'RGB',
      referenceCount: 202,
      cohortStats: {
        erythemaMin: 26,
        erythemaP25: 38.67,
        erythemaMedian: 47.85,
        erythemaP75: 54.74,
        erythemaMax: 79.17,
      },
      records: [],
    };

    const paleErythema = computeConjunctivaErythema(makeSolidImageData(195, 165, 165));
    const healthyErythema = computeConjunctivaErythema(makeSolidImageData(195, 110, 115));

    const paleScore = scoreFromReferenceMatches(paleErythema, mockIndex, []);
    const healthyScore = scoreFromReferenceMatches(healthyErythema, mockIndex, []);

    expect(paleErythema).toBeLessThan(healthyErythema);
    expect(paleScore).toBeGreaterThan(0.5);
    expect(healthyScore).toBeLessThan(0.5);
  });
});
