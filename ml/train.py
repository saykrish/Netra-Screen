"""Train MobileNetV3-Small on CP-AnemiC, tune validation threshold, evaluate test set, and export ONNX."""

from __future__ import annotations

import json
import random
import re
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from sklearn.metrics import accuracy_score, confusion_matrix, roc_auc_score, roc_curve
from sklearn.model_selection import StratifiedGroupKFold, StratifiedShuffleSplit
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms

from inspect_data import read_tabular_rows
from model import (
    CLASS_ORDER,
    IMAGENET_MEAN,
    IMAGENET_STD,
    INPUT_SIZE,
    NetraScreenClassifier,
    export_model_to_onnx,
)

SEED = 42
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def set_seed(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


@dataclass
class SampleRecord:
    path: Path
    label: int  # 0 = non_anemic, 1 = anemic
    person_id: str | None


class ConjunctivaDataset(Dataset):
    def __init__(self, records: list[SampleRecord], train: bool) -> None:
        self.records = records
        if train:
            # No strong hue or saturation jitter because conjunctival pallor is a color signal.
            self.transform = transforms.Compose(
                [
                    transforms.Resize((INPUT_SIZE, INPUT_SIZE)),
                    transforms.RandomRotation(degrees=10),
                    transforms.ColorJitter(
                        brightness=0.15,
                        contrast=0.15,
                        saturation=0.0,
                        hue=0.0,
                    ),
                    transforms.RandomApply(
                        [transforms.GaussianBlur(kernel_size=3, sigma=(0.1, 1.0))],
                        p=0.25,
                    ),
                    transforms.ToTensor(),
                    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
                ]
            )
        else:
            self.transform = transforms.Compose(
                [
                    transforms.Resize((INPUT_SIZE, INPUT_SIZE)),
                    transforms.ToTensor(),
                    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
                ]
            )

    def __len__(self) -> int:
        return len(self.records)

    def __getitem__(self, idx: int) -> tuple[torch.Tensor, int]:
        rec = self.records[idx]
        with Image.open(rec.path) as im:
            rgb = im.convert("RGB")
            tensor = self.transform(rgb)
        return tensor, rec.label


def infer_folder_label(rel_parts: tuple[str, ...]) -> int | None:
    """
    Infers label strictly from relative subfolders below raw_dir (never parent paths like CP-AnemiC).
    Returns 0 for non-anemic/control/healthy, 1 for anemic, or None if ambiguous.
    """
    tokens: list[str] = []
    for part in rel_parts[:-1]:
        tokens.extend(t for t in re.split(r"[^a-z0-9]+", part.lower()) if t)

    if any(t in {"non", "nonanemic", "nonanaemic", "normal", "healthy", "control", "negative", "negatives"} for t in tokens):
        return 0
    if any(t in {"anemic", "anaemic", "anemia", "anaemia", "positive", "positives"} for t in tokens):
        return 1
    return None


def load_cp_anemic_records(raw_dir: Path) -> tuple[list[SampleRecord], bool]:
    """
    Loads image paths and binary labels (0=non_anemic, 1=anemic) from data/raw/.
    Supports CSV / XLSX metadata or folder-based labels relative to raw_dir.
    Returns (records, has_person_ids).
    """
    if not raw_dir.exists():
        raise FileNotFoundError(f"Missing dataset directory: {raw_dir}")

    tabular = [
        p
        for p in sorted(raw_dir.rglob("*"))
        if p.is_file() and p.suffix.lower() in {".csv", ".xlsx"}
    ]
    images = [
        p
        for p in sorted(raw_dir.rglob("*"))
        if p.is_file() and p.suffix.lower() in IMAGE_EXTS
    ]

    if not images:
        raise FileNotFoundError(f"No images found inside {raw_dir}")

    records: list[SampleRecord] = []
    img_by_stem = {p.stem.lower(): p for p in images}
    img_by_name = {p.name.lower(): p for p in images}

    if tabular:
        fieldnames, rows = read_tabular_rows(tabular[0])
        cols = {c.lower().strip(): c for c in fieldnames}
        label_col = next(
            (cols[k] for k in cols if "anemi" in k or "label" in k or "class" in k or "target" in k),
            None,
        )
        id_col = next(
            (cols[k] for k in cols if "image" in k or "file" in k or "img" in k or "id" == k),
            None,
        )
        person_col = next(
            (cols[k] for k in cols if "person" in k or "patient" in k or "subject" in k),
            None,
        )
        if label_col and id_col:
            for row in rows:
                key = str(row.get(id_col, "")).strip().lower()
                img_path = img_by_name.get(key) or img_by_stem.get(Path(key).stem.lower())
                if not img_path:
                    continue
                raw_lbl = str(row.get(label_col, "")).strip().lower()
                is_anemic = (
                    raw_lbl in {"1", "yes", "true", "anemic", "anaemic", "positive"}
                    or ("non" not in raw_lbl and "anem" in raw_lbl)
                )
                person_id = str(row.get(person_col, "")).strip() if person_col else None
                records.append(SampleRecord(img_path, 1 if is_anemic else 0, person_id or None))
            if records:
                has_pids = person_col is not None and all(r.person_id for r in records)
                return records, has_pids

    for p in images:
        rel_parts = p.relative_to(raw_dir).parts
        label = infer_folder_label(rel_parts)
        if label is None:
            continue
        records.append(SampleRecord(p, label, None))

    if not records:
        raise ValueError(
            "Could not infer labels from data/raw/. Check metadata columns or folder names."
        )
    return records, False


def stratified_split(
    records: list[SampleRecord],
    has_person_ids: bool,
    seed: int = SEED,
) -> tuple[list[SampleRecord], list[SampleRecord], list[SampleRecord]]:
    y = np.array([r.label for r in records])
    idx = np.arange(len(records))

    if has_person_ids and all(r.person_id for r in records):
        groups = np.array([r.person_id for r in records])
        min_class_groups = min(
            len(set(groups[y == c])) for c in np.unique(y)
        )
        outer_splits = min(7, min_class_groups)
        if outer_splits >= 3:
            outer = StratifiedGroupKFold(n_splits=outer_splits, shuffle=True, random_state=seed)
            train_val_idx, test_idx = next(outer.split(idx, y, groups))
            inner_min_groups = min(
                len(set(groups[train_val_idx][y[train_val_idx] == c]))
                for c in np.unique(y[train_val_idx])
            )
            inner_splits = min(6, inner_min_groups)
            if inner_splits >= 2:
                inner = StratifiedGroupKFold(n_splits=inner_splits, shuffle=True, random_state=seed)
                tr_rel, val_rel = next(
                    inner.split(train_val_idx, y[train_val_idx], groups[train_val_idx])
                )
                train_idx = train_val_idx[tr_rel]
                val_idx = train_val_idx[val_rel]
                return (
                    [records[i] for i in train_idx],
                    [records[i] for i in val_idx],
                    [records[i] for i in test_idx],
                )

    splitter1 = StratifiedShuffleSplit(n_splits=1, test_size=0.30, random_state=seed)
    train_idx, temp_idx = next(splitter1.split(idx, y))
    splitter2 = StratifiedShuffleSplit(n_splits=1, test_size=0.50, random_state=seed)
    val_rel, test_rel = next(splitter2.split(temp_idx, y[temp_idx]))
    val_idx = temp_idx[val_rel]
    test_idx = temp_idx[test_rel]

    return (
        [records[i] for i in train_idx],
        [records[i] for i in val_idx],
        [records[i] for i in test_idx],
    )


def evaluate_probs(
    model: nn.Module,
    loader: DataLoader,
    device: torch.device,
) -> tuple[np.ndarray, np.ndarray]:
    model.eval()
    all_probs: list[float] = []
    all_labels: list[int] = []
    with torch.no_grad():
        for x, y in loader:
            x = x.to(device)
            logits = model(x)
            probs = torch.softmax(logits, dim=1)[:, 1].cpu().numpy()
            all_probs.extend(probs.tolist())
            all_labels.extend(y.numpy().tolist())
    return np.array(all_labels), np.array(all_probs)


def pick_validation_threshold(
    y_val: np.ndarray,
    probs_val: np.ndarray,
    min_sensitivity: float = 0.80,
) -> tuple[float, float, float]:
    """Selects threshold ONLY on validation set targeting sensitivity >= 0.80."""
    fpr, tpr, thresholds = roc_curve(y_val, probs_val)
    specificity = 1.0 - fpr
    valid = np.where((tpr >= min_sensitivity) & np.isfinite(thresholds))[0]
    if len(valid) > 0:
        best_idx = valid[np.argmax(specificity[valid])]
    else:
        best_idx = int(np.argmax(tpr - fpr))
    return float(thresholds[best_idx]), float(tpr[best_idx]), float(specificity[best_idx])


def compute_metrics(
    y_true: np.ndarray,
    probs: np.ndarray,
    threshold: float,
) -> dict[str, object]:
    preds = (probs >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, preds, labels=[0, 1]).ravel()
    sensitivity = tp / max(1, tp + fn)
    specificity = tn / max(1, tn + fp)
    auc = float(roc_auc_score(y_true, probs)) if len(np.unique(y_true)) > 1 else 0.5
    acc = float(accuracy_score(y_true, preds))
    return {
        "sensitivity": float(sensitivity),
        "specificity": float(specificity),
        "auc": auc,
        "accuracy": acc,
        "confusionMatrix": {
            "tn": int(tn),
            "fp": int(fp),
            "fn": int(fn),
            "tp": int(tp),
        },
    }


def train_and_export(
    raw_dir: Path,
    onnx_out: Path,
    config_out: Path,
    report_out: Path,
) -> int:
    if not raw_dir.exists() or not any(raw_dir.iterdir()):
        print(f"Cannot train: {raw_dir} is empty. Place CP-AnemiC dataset there first.")
        return 1

    set_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    records, has_person_ids = load_cp_anemic_records(raw_dir)
    train_recs, val_recs, test_recs = stratified_split(records, has_person_ids)

    train_loader = DataLoader(ConjunctivaDataset(train_recs, train=True), batch_size=32, shuffle=True)
    val_loader = DataLoader(ConjunctivaDataset(val_recs, train=False), batch_size=32, shuffle=False)
    test_loader = DataLoader(ConjunctivaDataset(test_recs, train=False), batch_size=32, shuffle=False)

    y_train = np.array([r.label for r in train_recs])
    counts = np.bincount(y_train, minlength=2)
    weights = torch.tensor(
        [len(y_train) / (2.0 * max(1, c)) for c in counts],
        dtype=torch.float32,
        device=device,
    )
    criterion = nn.CrossEntropyLoss(weight=weights)

    model = NetraScreenClassifier(pretrained=True).to(device)

    for param in model.features.parameters():
        param.requires_grad = False
    optimizer = torch.optim.AdamW(model.head.parameters(), lr=1e-3, weight_decay=1e-4)
    for _epoch in range(5):
        model.train()
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            optimizer.zero_grad()
            loss = criterion(model(x), y)
            loss.backward()
            optimizer.step()

    for param in model.features[-4:].parameters():
        param.requires_grad = True
    optimizer = torch.optim.AdamW(
        [
            {"params": model.features[-4:].parameters(), "lr": 1e-4},
            {"params": model.head.parameters(), "lr": 3e-4},
        ],
        weight_decay=1e-4,
    )

    best_auc = -1.0
    best_state = None
    patience = 5
    bad_epochs = 0

    for _epoch in range(20):
        model.train()
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            optimizer.zero_grad()
            loss = criterion(model(x), y)
            loss.backward()
            optimizer.step()

        y_val, probs_val = evaluate_probs(model, val_loader, device)
        val_auc = float(roc_auc_score(y_val, probs_val)) if len(np.unique(y_val)) > 1 else 0.5
        if val_auc > best_auc + 1e-4:
            best_auc = val_auc
            best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}
            bad_epochs = 0
        else:
            bad_epochs += 1
            if bad_epochs >= patience:
                break

    if best_state is not None:
        model.load_state_dict(best_state)
    model.to(device)

    y_val, probs_val = evaluate_probs(model, val_loader, device)
    threshold, val_sens, val_spec = pick_validation_threshold(y_val, probs_val, min_sensitivity=0.80)

    y_test, probs_test = evaluate_probs(model, test_loader, device)
    test_metrics = compute_metrics(y_test, probs_test, threshold)

    onnx_out.parent.mkdir(parents=True, exist_ok=True)
    export_model_to_onnx(model.cpu(), str(onnx_out))

    config_payload = {
        "inputWidth": INPUT_SIZE,
        "inputHeight": INPUT_SIZE,
        "channelOrder": "RGB",
        "threshold": round(threshold, 4),
        "classOrder": CLASS_ORDER,
        "positiveClassIndex": 1,
        "modelVersion": "mobilenetv3-small-cp-anemic-v1",
        "resizingAssumptions": (
            f"Bilinear resize of cropped guide region directly to {INPUT_SIZE}x{INPUT_SIZE} RGB [0,1]; "
            "ImageNet mean/std normalization and Softmax are embedded inside the ONNX graph."
        ),
        "metrics": {
            "datasetName": "CP-AnemiC (Ghana children 6-59 months)",
            "splitInfo": f"70/15/15 stratified (person_ids={has_person_ids}, seed={SEED})",
            "testSize": len(test_recs),
            **test_metrics,
        },
    }
    config_out.write_text(json.dumps(config_payload, indent=2), encoding="utf-8")

    cm = test_metrics["confusionMatrix"]
    poor_note = (
        "\n> **Note:** Performance is weak on this split; do not deploy clinically without further data curation.\n"
        if test_metrics["auc"] < 0.70 or test_metrics["sensitivity"] < 0.75
        else ""
    )

    report_md = f"""# NetraScreen Model Evaluation Report

- **Dataset:** CP-AnemiC (`data/raw/`)
- **Total images:** {len(records)} (Train: {len(train_recs)}, Val: {len(val_recs)}, Test: {len(test_recs)})
- **Person-level grouping available:** {has_person_ids}
- **Validation threshold selection:** `{threshold:.4f}` (Val Sensitivity: `{val_sens:.3f}`, Val Specificity: `{val_spec:.3f}`)
- **Resizing assumptions:** Cropped lower-eyelid guide region resized directly to {INPUT_SIZE}x{INPUT_SIZE} RGB `[0, 1]`; normalization and softmax run inside the ONNX model.

## Held-out Test Set Metrics

| Metric | Value |
|---|---|
| Sensitivity (Recall) | {test_metrics['sensitivity']:.4f} |
| Specificity | {test_metrics['specificity']:.4f} |
| ROC AUC | {test_metrics['auc']:.4f} |
| Accuracy | {test_metrics['accuracy']:.4f} |
| Confusion Matrix (TN / FP / FN / TP) | {cm['tn']} / {cm['fp']} / {cm['fn']} / {cm['tp']} |
{poor_note}"""
    report_out.write_text(report_md, encoding="utf-8")
    print(report_md)
    return 0


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    return train_and_export(
        raw_dir=root / "data" / "raw",
        onnx_out=root / "app" / "public" / "models" / "netrascreen.onnx",
        config_out=root / "app" / "public" / "models" / "model_config.json",
        report_out=root / "ml" / "REPORT.md",
    )


if __name__ == "__main__":
    sys.exit(main())
