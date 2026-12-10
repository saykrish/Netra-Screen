import type { InferenceSession } from 'onnxruntime-web/wasm';
import { MODEL_ASSET_PATHS, USE_MOCK_MODEL } from '../config/modelFlag';
import { listReferralsFromDb } from './referralsDb';
import type {
  ModelConfig,
  ReferenceMatch,
  ScreeningPrediction,
} from '../types/screening';

export interface ReferenceIndexRecord {
  id: string;
  cohort: string;
  referenceLabel: 'normal_ref' | 'pale_ref' | 'unlabeled';
  erythemaIndex: number;
  pinkRatio: number;
  embeddingB64: string;
}

export interface ReferenceIndexPayload {
  modelVersion: string;
  embeddingDim: number;
  quantizationScale: number;
  inputWidth: number;
  inputHeight: number;
  channelOrder: 'RGB' | 'BGR';
  referenceCount: number;
  cohortStats: {
    erythemaMin: number;
    erythemaP25: number;
    erythemaMedian: number;
    erythemaP75: number;
    erythemaMax: number;
  };
  records: ReferenceIndexRecord[];
}

const DEFAULT_FALLBACK_CONFIG: ModelConfig = {
  inputWidth: 224,
  inputHeight: 224,
  channelOrder: 'RGB',
  threshold: 0.5,
  classOrder: ['non_anemic', 'anemic'],
  positiveClassIndex: 1,
  modelVersion: 'mobilenetv3-small-embedder-v1',
};

let cachedConfig: ModelConfig | null = null;
let cachedReferenceIndexPromise: Promise<ReferenceIndexPayload | null> | null = null;
const sessionCache = new Map<string, Promise<InferenceSession>>();

export function resetInferenceCaches(): void {
  cachedConfig = null;
  cachedReferenceIndexPromise = null;
  sessionCache.clear();
}

export async function getModelConfig(): Promise<ModelConfig> {
  if (USE_MOCK_MODEL) {
    return DEFAULT_FALLBACK_CONFIG;
  }
  if (cachedConfig) {
    return cachedConfig;
  }
  const resp = await fetch(MODEL_ASSET_PATHS.config);
  if (!resp.ok) {
    throw new Error(`Failed to load model config: ${resp.status}`);
  }
  const parsed = (await resp.json()) as ModelConfig;
  cachedConfig = parsed;
  return parsed;
}

export async function getReferenceIndex(): Promise<ReferenceIndexPayload | null> {
  if (cachedReferenceIndexPromise) {
    return cachedReferenceIndexPromise;
  }
  cachedReferenceIndexPromise = (async () => {
    try {
      const resp = await fetch('/models/reference_index.json');
      if (!resp.ok) {
        return null;
      }
      return (await resp.json()) as ReferenceIndexPayload;
    } catch {
      return null;
    }
  })();
  return cachedReferenceIndexPromise;
}

async function getOrtSession(modelPath: string): Promise<InferenceSession> {
  const existing = sessionCache.get(modelPath);
  if (existing) {
    return existing;
  }

  const created = (async () => {
    const ort = await import('onnxruntime-web/wasm');
    ort.env.wasm.wasmPaths = '/ort/';
    ort.env.wasm.numThreads = 1;
    return ort.InferenceSession.create(modelPath, {
      executionProviders: ['wasm'],
    });
  })();

  sessionCache.set(modelPath, created);
  try {
    return await created;
  } catch (err) {
    sessionCache.delete(modelPath);
    throw err;
  }
}

/**
 * Computes mean erythema index R - 0.5*(G + B) over pink/red conjunctival pixels
 * inside the cropped guide region (matching ml/build_reference_index.py).
 */
export function computeConjunctivaErythema(imageData: ImageData): number {
  const { data } = imageData;
  const totalPixels = Math.floor(data.length / 4);
  let pinkSum = 0;
  let pinkCount = 0;
  let allSum = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const erythema = r - 0.5 * (g + b);
    allSum += erythema;
    if (r >= 60 && r - g >= 12 && r - b >= 15) {
      pinkSum += erythema;
      pinkCount += 1;
    }
  }

  const mean =
    pinkCount > 0 ? pinkSum / pinkCount : totalPixels > 0 ? allSum / totalPixels : 45;
  return Number(mean.toFixed(2));
}

export function decodeEmbeddingB64(b64: string, scale = 127): Float32Array {
  const bin = atob(b64);
  const out = new Float32Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    const unsigned = bin.charCodeAt(i);
    const signed = unsigned > 127 ? unsigned - 256 : unsigned;
    out[i] = signed / scale;
  }
  return out;
}

export function encodeEmbeddingB64(vec: Float32Array, scale = 127): string {
  const bytes = new Uint8Array(vec.length);
  for (let i = 0; i < vec.length; i += 1) {
    const q = Math.max(-127, Math.min(127, Math.round(vec[i] * scale)));
    bytes[i] = q < 0 ? 256 + q : q;
  }
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export function cosineSimilarity(
  a: Float32Array,
  b: Float32Array,
): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Extracts normalized CHW float32 tensor in [0, 1] matching Python PIL -> float32 / 255.0.
 * Honors channelOrder ('RGB' or 'BGR'). Normalization + Softmax/L2 live inside ONNX.
 */
export function imageDataToRgbTensorData(
  imageData: ImageData,
  width: number,
  height: number,
  channelOrder: 'RGB' | 'BGR' = 'RGB',
): Float32Array {
  const { data } = imageData;
  const planeSize = width * height;
  const tensor = new Float32Array(3 * planeSize);
  const c0 = channelOrder === 'BGR' ? 2 : 0;
  const c2 = channelOrder === 'BGR' ? 0 : 2;
  for (let i = 0; i < planeSize; i += 1) {
    const rgbaIdx = i * 4;
    tensor[i] = data[rgbaIdx + c0] / 255;
    tensor[planeSize + i] = data[rgbaIdx + 1] / 255;
    tensor[2 * planeSize + i] = data[rgbaIdx + c2] / 255;
  }
  return tensor;
}

function resizeImageDataForModel(
  croppedImageData: ImageData,
  targetW: number,
  targetH: number,
): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D canvas for model preprocessing');
  }

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = croppedImageData.width;
  tempCanvas.height = croppedImageData.height;
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) {
    throw new Error('Could not create temporary canvas');
  }
  tempCtx.putImageData(croppedImageData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tempCanvas, 0, 0, targetW, targetH);
  return ctx.getImageData(0, 0, targetW, targetH);
}

/**
 * Estimates pallor risk relative to the 202-image reference conjunctiva cohort
 * and labeled 1997 pale/normal anchors + saved local IndexedDB embeddings.
 */
export function scoreFromReferenceMatches(
  erythemaIndex: number,
  refIndex: ReferenceIndexPayload | null,
  topMatches: ReferenceMatch[],
): number {
  const p25 = refIndex?.cohortStats.erythemaP25 ?? 38.67;
  const p75 = refIndex?.cohortStats.erythemaP75 ?? 54.74;
  const mid = (p25 + p75) / 2; // ~46.7 (calibrated against 202-image cohort & 1997 pale=48.8)
  const span = Math.max(8, (p75 - p25) * 0.85);

  // Lower erythema (paler conjunctiva) -> higher pallor risk score
  const z = (mid - erythemaIndex) / span;
  const erythemaProb = 1 / (1 + Math.exp(-z * 1.45));

  // If query strongly resembles a labeled 1997 pale/normal anchor, incorporate mild similarity nudge
  let anchorAdj = 0;
  for (const m of topMatches) {
    if (m.referenceLabel === 'pale_ref' && m.similarity >= 0.72) {
      anchorAdj += 0.14 * m.similarity;
    } else if (m.referenceLabel === 'normal_ref' && m.similarity >= 0.72) {
      anchorAdj -= 0.14 * m.similarity;
    }
  }

  const raw = Math.max(0.05, Math.min(0.95, erythemaProb + anchorAdj));
  return Number(raw.toFixed(3));
}

async function runReferenceSimilarityInference(
  croppedImageData: ImageData,
): Promise<ScreeningPrediction> {
  const erythemaIndex = computeConjunctivaErythema(croppedImageData);
  const refIndex = await getReferenceIndex();
  const inputW = refIndex?.inputWidth ?? 224;
  const inputH = refIndex?.inputHeight ?? 224;
  const channelOrder = refIndex?.channelOrder ?? 'RGB';

  let queryEmbedding: Float32Array | null = null;
  let embeddingB64: string | undefined;

  try {
    const ort = await import('onnxruntime-web/wasm');
    const session = await getOrtSession('/models/netrascreen_embedder.onnx');
    const resized = resizeImageDataForModel(croppedImageData, inputW, inputH);
    const floatData = imageDataToRgbTensorData(resized, inputW, inputH, channelOrder);
    const inputTensor = new ort.Tensor('float32', floatData, [1, 3, inputH, inputW]);
    const outputs = await session.run({ [session.inputNames[0]]: inputTensor });
    const rawVec = outputs[session.outputNames[0]].data as Float32Array;
    queryEmbedding = rawVec;
    embeddingB64 = encodeEmbeddingB64(rawVec, refIndex?.quantizationScale ?? 127);
  } catch {
    // Fallback gracefully if WASM cannot initialize in non-browser unit test environments
    queryEmbedding = null;
  }

  const matches: ReferenceMatch[] = [];
  if (queryEmbedding && refIndex) {
    const scale = refIndex.quantizationScale || 127;
    for (const rec of refIndex.records) {
      const refVec = decodeEmbeddingB64(rec.embeddingB64, scale);
      const sim = cosineSimilarity(queryEmbedding, refVec);
      matches.push({
        id: rec.id,
        source: 'reference_db',
        cohort: rec.cohort,
        similarity: Number(Math.max(0, Math.min(1, sim)).toFixed(3)),
        erythemaIndex: rec.erythemaIndex,
        referenceLabel: rec.referenceLabel,
      });
    }
  }

  // Also compare against saved records in existing Dexie IndexedDB database
  try {
    const localRows = await listReferralsFromDb();
    const scale = refIndex?.quantizationScale ?? 127;
    for (const row of localRows) {
      if (row.embeddingB64 && queryEmbedding) {
        const localVec = decodeEmbeddingB64(row.embeddingB64, scale);
        const sim = cosineSimilarity(queryEmbedding, localVec);
        matches.push({
          id: row.nameOrId,
          source: 'local_db',
          cohort: row.village ? `Saved (${row.village})` : 'Saved Screening',
          similarity: Number(Math.max(0, Math.min(1, sim)).toFixed(3)),
          erythemaIndex: row.erythemaIndex ?? erythemaIndex,
          risk: row.risk,
        });
      }
    }
  } catch {
    // Ignore IndexedDB query errors during similarity lookup
  }

  matches.sort((a, b) => b.similarity - a.similarity);
  const topMatches = matches.slice(0, 3);
  const threshold = 0.5;
  const score = scoreFromReferenceMatches(erythemaIndex, refIndex, topMatches);

  return {
    score,
    risk: score >= threshold ? 'higher' : 'low',
    threshold,
    isMock: true,
    mode: 'reference_similarity',
    erythemaIndex,
    referenceCount: refIndex?.referenceCount ?? 0,
    topMatches,
    embeddingB64,
  };
}

export async function runScreeningInference(
  croppedImageData: ImageData,
): Promise<ScreeningPrediction> {
  if (USE_MOCK_MODEL) {
    return runReferenceSimilarityInference(croppedImageData);
  }

  const config = await getModelConfig();
  const ort = await import('onnxruntime-web/wasm');
  const session = await getOrtSession(MODEL_ASSET_PATHS.onnx);

  const resized = resizeImageDataForModel(
    croppedImageData,
    config.inputWidth,
    config.inputHeight,
  );
  const floatData = imageDataToRgbTensorData(
    resized,
    config.inputWidth,
    config.inputHeight,
    config.channelOrder,
  );
  const inputTensor = new ort.Tensor('float32', floatData, [
    1,
    3,
    config.inputHeight,
    config.inputWidth,
  ]);

  const inputName = session.inputNames[0];
  const outputs = await session.run({ [inputName]: inputTensor });
  const outputName = session.outputNames[0];
  const probabilities = outputs[outputName].data as Float32Array;
  const rawScore = probabilities[config.positiveClassIndex] ?? 0;
  const score = Number(Math.max(0, Math.min(1, rawScore)).toFixed(4));

  return {
    score,
    risk: score >= config.threshold ? 'higher' : 'low',
    threshold: config.threshold,
    isMock: false,
    mode: 'supervised_onnx',
  };
}
