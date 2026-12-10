import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(__dirname, '..');
const ortDist = resolve(appRoot, 'node_modules', 'onnxruntime-web', 'dist');
const outDir = resolve(appRoot, 'public', 'ort');

const files = [
  'ort-wasm-simd-threaded.mjs',
  'ort-wasm-simd-threaded.wasm',
];

mkdirSync(outDir, { recursive: true });

for (const file of files) {
  const src = resolve(ortDist, file);
  const dst = resolve(outDir, file);
  if (existsSync(src)) {
    copyFileSync(src, dst);
  } else {
    console.warn(`Warning: missing ${src}`);
  }
}
console.log(`Copied ONNX Runtime WASM assets to ${outDir}`);
