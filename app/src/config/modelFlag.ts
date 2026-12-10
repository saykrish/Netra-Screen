/**
 * Single switch controlling whether NetraScreen uses the demo mock model
 * or the trained ONNX model bundled in /models/netrascreen.onnx.
 *
 * Set VITE_USE_MOCK_MODEL=false in .env once a real ONNX model is exported.
 */
export const USE_MOCK_MODEL: boolean =
  import.meta.env.VITE_USE_MOCK_MODEL !== 'false';

export const MODEL_ASSET_PATHS = {
  onnx: '/models/netrascreen.onnx',
  config: '/models/model_config.json',
} as const;
