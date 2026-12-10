# NetraScreen Progress

## Status Summary
- **Healthcare UI Redesign:** Clean white background (`#FFFFFF` / `#F8FAFC`) with teal (`#0D9488`), mint (`#10B981`), and subtle blue (`#0284C7`) Tailwind theme tokens, responsive desktop sidebar + mobile bottom navigation bar (hidden on camera capture), full EN/HI translations (`Plus Jakarta Sans` + `Noto Sans Devanagari` bundled locally), and `48px+` touch targets.
- **Essential Clinical Screens & Features:**
  - **Dashboard (`/`):** Start Screening CTA, live Total Screened and High-Risk Cases counts, Recent Activity list from IndexedDB, and preliminary-screening disclaimer (no dummy patients or fake stats).
  - **Patient Registration (`/details`):** 3-step indicator, Name/ID, Age with Months/Years toggle and 6–59m clinical training range warning, optional Village/Ward, verbal consent, Open Camera CTA.
  - **AI Screening (`/capture`):** Camera capture (`object-cover` aligned eyelid guide), Upload Photo fallback, bilingual Photo Quality Check warning sheet, and **AI Analysis scanning animation** with 3 live progress steps.
  - **Results (`/result`):** High/Low risk status, animated Model score ring, MobileNetV3-Small ONNX closest matches across the 202 reference images + saved IndexedDB records, simple explanation, Hindi MP3 guidance button, Save Record / New Screening actions, and prominent *"Estimated result only — not a medical diagnosis. Confirm with a blood test."* disclaimer.
  - **Referral List (`/referrals`):** High-risk prioritized list, status filters (`Pending`, `Referred`, `Tested`), inline status updates, delete confirmation, and UTF-8 BOM CSV export.
  - **Patient History (`/history`):** Chronological view of all saved screenings with search, risk filters, and delete confirmation.
  - **Settings & Info (`/settings`, `/about` redirects here):** Language selection, Offline status badge (`Offline ready`), Clear all local records with confirmation, clinical limitations, model status, and device-privacy note.
- **Reference Database & Real ONNX Engine:** Indexed 202 clinical conjunctiva photos in `data/sample_images/` and `app/public/models/reference_index.json` (`181.1 KB`) using `app/public/models/netrascreen_embedder.onnx` (`3,893.4 KB`), combined with local Dexie IndexedDB records in `app/src/services/inference.ts`.

## Verification (Latest Run)
- `tsc -b` (`npm run typecheck`): passed
- `vite build`: passed (`PWA v1.3.0`, 64 precache entries, `20,038.01 KiB`)
- `vitest run`: 19/19 passed (5 test files)
- `playwright test`: 1/1 passed (full workflow across Dashboard, Registration, blurry/dark quality rejections, AI scan animation, real ONNX similarity result, Referrals, History, Settings, 1280px desktop + 360px EN/HI mobile, and offline reload with 0 console/network errors)
- `pytest ml -v`: 10/10 passed
