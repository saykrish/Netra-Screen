# NetraScreen Model Evaluation Report

## Status: Pending Dataset (`data/raw/` missing)

Real model training has **not** been executed because the **CP-AnemiC** dataset is not yet present in `data/raw/`.

No metrics, accuracy figures, or confusion matrix numbers are fabricated. Once CP-AnemiC is placed in `data/raw/`, run:

```bash
ml/.venv/Scripts/python.exe ml/inspect_data.py
ml/.venv/Scripts/python.exe ml/train.py
```

This will:
1. Inspect `data/raw/` and write `ml/INSPECTION.md`.
2. Split data 70/15/15 (stratified, grouped by person ID if available, seed=42).
3. Train pretrained MobileNetV3-Small (GAP + 1 linear layer, class-weighted loss, head warmup then last-block fine-tuning with early stopping on validation ROC AUC).
4. Tune threshold on **validation** data (targeting sensitivity >= 0.80).
5. Evaluate on the held-out **test** set and overwrite this file (`ml/REPORT.md`) with real metrics.
6. Export `app/public/models/netrascreen.onnx` (normalization + softmax embedded) and `app/public/models/model_config.json`.
