"""Inspect CP-AnemiC raw dataset in data/raw/ and write ml/INSPECTION.md."""

from __future__ import annotations

import csv
import hashlib
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from PIL import Image

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def md5_file(path: Path) -> str:
    h = hashlib.md5()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def read_xlsx_rows(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    """Pure-Python minimal .xlsx first-sheet reader (avoids pandas .pyd DLL dependencies)."""
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    with zipfile.ZipFile(path, "r") as zf:
        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in root.findall(f"{ns}si"):
                text = "".join(t.text or "" for t in si.iter(f"{ns}t"))
                shared_strings.append(text)

        sheet_names = sorted(
            n for n in zf.namelist() if n.startswith("xl/worksheets/sheet") and n.endswith(".xml")
        )
        if not sheet_names:
            return [], []

        sheet_root = ET.fromstring(zf.read(sheet_names[0]))
        raw_rows: list[list[str]] = []
        for row_el in sheet_root.findall(f".//{ns}sheetData/{ns}row"):
            cells: list[str] = []
            for c in row_el.findall(f"{ns}c"):
                ctype = c.attrib.get("t", "")
                if ctype == "inlineStr":
                    val = "".join(t.text or "" for t in c.iter(f"{ns}t"))
                else:
                    v_el = c.find(f"{ns}v")
                    raw_val = v_el.text if v_el is not None and v_el.text is not None else ""
                    if ctype == "s" and raw_val.isdigit():
                        idx = int(raw_val)
                        val = shared_strings[idx] if idx < len(shared_strings) else ""
                    else:
                        val = raw_val
                cells.append(val)
            if any(cell.strip() for cell in cells):
                raw_rows.append(cells)

    if not raw_rows:
        return [], []
    headers = [h.strip() for h in raw_rows[0]]
    records: list[dict[str, str]] = []
    for row in raw_rows[1:]:
        rec = {
            headers[i]: (row[i] if i < len(row) else "")
            for i in range(len(headers))
            if headers[i]
        }
        records.append(rec)
    return [h for h in headers if h], records


def read_tabular_rows(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    suf = path.suffix.lower()
    if suf == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            cols = list(reader.fieldnames or [])
            rows = [{k: str(v or "") for k, v in r.items()} for r in reader]
        return cols, rows
    if suf == ".xlsx":
        return read_xlsx_rows(path)
    return [], []


def find_dataset_files(raw_dir: Path) -> tuple[list[Path], list[Path]]:
    tabular: list[Path] = []
    images: list[Path] = []
    for p in sorted(raw_dir.rglob("*")):
        if not p.is_file():
            continue
        suf = p.suffix.lower()
        if suf in {".csv", ".xlsx", ".xls"}:
            tabular.append(p)
        elif suf in IMAGE_EXTS:
            images.append(p)
    return tabular, images


def inspect_raw_dataset(raw_dir: Path, report_path: Path) -> int:
    if not raw_dir.exists() or not any(raw_dir.iterdir()):
        print(
            f"[NetraScreen] No dataset files found in {raw_dir}.\n"
            "Please download the CP-AnemiC dataset into data/raw/ and re-run."
        )
        return 1

    tabular, images = find_dataset_files(raw_dir)
    lines: list[str] = [
        "# CP-AnemiC Dataset Inspection",
        "",
        f"- **Raw directory:** `{raw_dir}`",
        f"- **Tabular files found:** {len(tabular)}",
        f"- **Image files found:** {len(images)}",
        "",
    ]

    for tab in tabular:
        lines.append(f"## Metadata file: `{tab.name}`")
        if tab.suffix.lower() in {".csv", ".xlsx"}:
            cols, rows = read_tabular_rows(tab)
            nulls = {
                c: sum(1 for r in rows if not str(r.get(c, "")).strip())
                for c in cols
            }
            lines.append(f"- Shape: {len(rows)} rows x {len(cols)} columns")
            lines.append(f"- Columns: `{cols}`")
            lines.append(f"- Missing values per column: `{nulls}`")
        else:
            lines.append("- Legacy `.xls` detected; convert to `.csv` or `.xlsx` for inspection.")
        lines.append("")

    sizes: list[tuple[int, int]] = []
    hashes: dict[str, list[str]] = {}
    corrupt: list[str] = []

    for img_path in images:
        try:
            with Image.open(img_path) as im:
                sizes.append(im.size)
        except Exception as exc:
            corrupt.append(f"{img_path.name}: {exc}")
            continue
        digest = md5_file(img_path)
        hashes.setdefault(digest, []).append(str(img_path.relative_to(raw_dir)))

    dup_groups = [paths for paths in hashes.values() if len(paths) > 1]
    lines.append("## Image statistics")
    if sizes:
        widths = [w for w, _ in sizes]
        heights = [h for _, h in sizes]
        aspects = [w / max(1, h) for w, h in sizes]
        lines.append(
            f"- Width range: {min(widths)}–{max(widths)} px | "
            f"Height range: {min(heights)}–{max(heights)} px"
        )
        lines.append(
            f"- Aspect ratio (W/H) range: {min(aspects):.2f}–{max(aspects):.2f}"
        )
    lines.append(f"- Corrupt/unreadable images: {len(corrupt)}")
    lines.append(f"- Exact duplicate image hash groups: {len(dup_groups)}")

    report_path.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    return 0


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    raw_dir = root / "data" / "raw"
    report_path = root / "ml" / "INSPECTION.md"
    return inspect_raw_dataset(raw_dir, report_path)


if __name__ == "__main__":
    sys.exit(main())
