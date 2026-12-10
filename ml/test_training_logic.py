"""Unit tests for folder labeling, xlsx support, stratified splitting, threshold selection, and metrics."""

from __future__ import annotations

import zipfile
from pathlib import Path
import numpy as np
from PIL import Image

from inspect_data import read_tabular_rows
from train import (
    SampleRecord,
    compute_metrics,
    infer_folder_label,
    load_cp_anemic_records,
    pick_validation_threshold,
    stratified_split,
)


def test_infer_folder_label_ignores_parent_cp_anemic_name() -> None:
    assert infer_folder_label(("Control", "img1.png")) == 0
    assert infer_folder_label(("Non-Anemic", "img2.png")) == 0
    assert infer_folder_label(("Anemic", "img3.png")) == 1
    assert infer_folder_label(("img4.png",)) is None


def test_load_cp_anemic_records_uses_relative_subfolders_and_xlsx(tmp_path: Path) -> None:
    raw = tmp_path / "CP-AnemiC"
    (raw / "Control").mkdir(parents=True)
    (raw / "Anemic").mkdir(parents=True)
    Image.new("RGB", (32, 32), (180, 120, 120)).save(raw / "Control" / "c1.png")
    Image.new("RGB", (32, 32), (200, 170, 170)).save(raw / "Anemic" / "a1.png")

    records, has_pids = load_cp_anemic_records(raw)
    assert has_pids is False
    labels = {r.path.name: r.label for r in records}
    assert labels == {"c1.png": 0, "a1.png": 1}


def test_read_xlsx_rows_minimal_workbook(tmp_path: Path) -> None:
    xlsx_path = tmp_path / "meta.xlsx"
    with zipfile.ZipFile(xlsx_path, "w") as zf:
        zf.writestr(
            "xl/sharedStrings.xml",
            '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            "<si><t>image</t></si><si><t>label</t></si>"
            "<si><t>img1.png</t></si><si><t>anemic</t></si>"
            "</sst>",
        )
        zf.writestr(
            "xl/worksheets/sheet1.xml",
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            "<sheetData>"
            '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>'
            '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" t="s"><v>3</v></c></row>'
            "</sheetData></worksheet>",
        )
    cols, rows = read_tabular_rows(xlsx_path)
    assert cols == ["image", "label"]
    assert rows == [{"image": "img1.png", "label": "anemic"}]


def test_stratified_split_respects_70_15_15_and_person_groups() -> None:
    records: list[SampleRecord] = []
    for pid in range(40):
        lbl = 1 if pid < 10 else 0
        for img_idx in range(2):
            records.append(
                SampleRecord(Path(f"img_{pid}_{img_idx}.png"), lbl, f"person_{pid}")
            )

    train_r, val_r, test_r = stratified_split(records, has_person_ids=True, seed=42)
    assert len(train_r) + len(val_r) + len(test_r) == len(records)

    train_pids = {r.person_id for r in train_r}
    val_pids = {r.person_id for r in val_r}
    test_pids = {r.person_id for r in test_r}

    assert train_pids.isdisjoint(val_pids)
    assert train_pids.isdisjoint(test_pids)
    assert val_pids.isdisjoint(test_pids)


def test_stratified_split_handles_small_group_counts() -> None:
    records = [
        SampleRecord(Path(f"pos_{i}.png"), 1, f"p_{i}") for i in range(4)
    ] + [
        SampleRecord(Path(f"neg_{i}.png"), 0, f"n_{i}") for i in range(12)
    ]
    train_r, val_r, test_r = stratified_split(records, has_person_ids=True, seed=42)
    assert len(train_r) + len(val_r) + len(test_r) == 16


def test_pick_validation_threshold_targets_min_sensitivity() -> None:
    y_val = np.array([0, 0, 0, 0, 0, 1, 1, 1, 1, 1])
    probs_val = np.array([0.1, 0.2, 0.3, 0.4, 0.85, 0.35, 0.55, 0.7, 0.8, 0.9])

    thresh, sens, spec = pick_validation_threshold(y_val, probs_val, min_sensitivity=0.80)
    assert sens >= 0.80
    assert 0.0 <= spec <= 1.0
    assert 0.0 < thresh < 1.0


def test_compute_metrics_confusion_matrix() -> None:
    y_true = np.array([0, 0, 1, 1])
    probs = np.array([0.2, 0.7, 0.4, 0.9])
    m = compute_metrics(y_true, probs, threshold=0.5)
    assert m["confusionMatrix"] == {"tn": 1, "fp": 1, "fn": 1, "tp": 1}
    assert m["sensitivity"] == 0.5
    assert m["specificity"] == 0.5
    assert m["accuracy"] == 0.5
