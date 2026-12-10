# NetraScreen

**NetraScreen** is an offline-first, mobile-first Progressive Web App (PWA) designed to help ASHA health workers in India screen for **anemia risk** from a close-up photo of the inner lower eyelid (palpebral conjunctiva).

> **Important:** NetraScreen is a **screening aid, not a diagnosis**. Every result states *"Screening only. Confirm with a blood test."* It does not display an estimated hemoglobin (Hb) value, and no photos or personal data leave the device.

---

## Project Structure

- `app/` — React + strict TypeScript + Vite + Tailwind CSS + React Router + Dexie (IndexedDB) + `vite-plugin-pwa` + `onnxruntime-web` (WASM)
- `ml/` — Python ML pipeline (PyTorch, torchvision MobileNetV3-Small, scikit-learn, ONNX, onnxruntime, gTTS audio generator, `pytest` parity tests)
- `data/` — Git-ignored dataset directory (`data/raw/` for CP-AnemiC)
- `PROGRESS.md` — Build progress log

---

## Setup & Installation

Open your terminal inside the **`Netra-Screen` project root folder** before running any commands below.

### 1. Frontend (`app/`)

Requires Node.js (tested on v26.13.0) and npm.

```bash
cd app
npm install
```

> **Note for Windows environments:** `app/package.json` pins Vite `6.4.6` with `@rollup/wasm-node` so `npm install`, `npm run build`, and `npm test` run without unsigned native `.node` Rollup/Rolldown bindings.

### 2. Python ML & Audio (`ml/`)

Requires Python 3.11+.

```bash
python -m venv ml/.venv
ml/.venv/Scripts/python.exe -m pip install -r ml/requirements.txt
```

*(On macOS/Linux, use `ml/.venv/bin/python` instead of `ml/.venv/Scripts/python.exe`.)*

---

## Running the App

### Development server

```bash
cd app
npm run dev
```

By default, `USE_MOCK_MODEL` (`VITE_USE_MOCK_MODEL !== 'false'`) is enabled because `data/raw/` is not bundled in this repository. When mock mode is active, a persistent **"DEMO MODEL, NOT REAL RESULTS"** banner is shown on every screen.

### Production PWA build & preview

```bash
cd app
npm run build
npm run preview
```

During `prebuild`, `app/scripts/copy-ort-wasm.mjs` copies the `onnxruntime-web` WASM runtime locally to `app/public/ort/`. All fonts (`@fontsource/noto-sans`, `@fontsource/noto-sans-devanagari`), icons, Hindi MP3 audio clips (`app/public/audio/*.mp3`), and WASM files are bundled locally with zero CDN links. Workbox precaching is configured with a 64 MB file size limit (`maximumFileSizeToCacheInBytes`) and shows **"Ready for offline use"** only after precaching succeeds.

---

## Training the Real Model (`ml/`)

1. Download the **CP-AnemiC** dataset into `data/raw/`.
2. Inspect the dataset from the **project root** (columns, image sizes, missing/duplicate files):
   ```powershell
   # Windows PowerShell (from Netra-Screen root)
   .\ml\.venv\Scripts\python.exe ml\inspect_data.py
   ```
3. Train MobileNetV3-Small (70/15/15 stratified split, person-grouped when IDs exist, class weights, two-stage fine-tuning with early stopping on validation AUC, validation-only threshold selection targeting sensitivity >= 0.80, ONNX export with embedded ImageNet normalization + softmax):
   ```powershell
   # Windows PowerShell (from Netra-Screen root)
   .\ml\.venv\Scripts\python.exe ml\train.py
   ```
   This outputs:
   - `ml/REPORT.md` (held-out test sensitivity, specificity, AUC, accuracy, confusion matrix)
   - `app/public/models/netrascreen.onnx`
   - `app/public/models/model_config.json`
4. Disable the mock model flag by setting `VITE_USE_MOCK_MODEL=false` in `app/.env` and rebuild `app/`.

### Regenerating Hindi Audio Clips

```bash
ml/.venv/Scripts/python.exe ml/generate_audio.py
```

---

## Testing on a Phone (HTTPS Requirement)

Mobile browsers block `navigator.mediaDevices.getUserMedia` (rear camera access) and Service Worker registration over plain `http://192.168.x.x` LAN URLs. Camera + PWA offline testing require either **`https://`** or **`localhost`**:

- **Option A (Android USB debugging via `localhost`):**
  1. Connect the Android phone via USB with USB Debugging enabled.
  2. Run `npm run preview -- --port 4173 --host 127.0.0.1` inside `app/`.
  3. Run `adb reverse tcp:4173 tcp:4173`.
  4. Open `http://localhost:4173` in Chrome on the phone.
- **Option B (Local HTTPS on LAN):**
  Serve `app/dist/` behind a local HTTPS proxy (such as Caddy or mkcert + Vite HTTPS) trusted on the test device, and open the `https://<your-lan-ip>:<port>` URL.

If camera permission is denied or unavailable, the Capture screen provides an **"Upload photo"** fallback.

---

## Running All Tests

```bash
# Frontend unit tests (Vitest: shell, quality gate, Dexie persistence, CSV export, Hindi audio)
cd app && npm test

# End-to-end tests against production PWA build (Playwright: 360x800 mobile, desktop, quality rejection, offline reload)
cd app && npm run test:e2e

# Python ML architecture, split, threshold, and 20-image PyTorch/ONNX/JS parity tests
ml/.venv/Scripts/python.exe -m pytest ml -v
```

---

## Known Limitations

- **Clinical validation gap:** The CP-AnemiC dataset was collected from **children aged 6–59 months in Ghana** and has **not been clinically validated in India**. Performance across different populations, age groups, and lighting conditions may differ substantially.
- **Age warning:** The app warns whenever the entered age is outside 6–59 months.
- **Screening only:** Visual conjunctival pallor can be affected by camera white balance, dim indoor lighting, glare, or eye redness/irritation. Always confirm with a blood test.
- **No hemoglobin estimation:** NetraScreen outputs only a screening risk category and score, never an estimated Hb value.
- **Demo mode:** Until `data/raw/` is supplied and `ml/train.py` is run, the app runs in demo mock mode (`DEMO MODEL, NOT REAL RESULTS`).
