"""Export MobileNetV3-Small ONNX embedder and build reference_index.json from data/sample_images/."""

from __future__ import annotations

import base64
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

from model import INPUT_SIZE, NetraScreenEmbedder, export_embedder_to_onnx

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".bmp", ".webp"}


def classify_cohort(filename: str) -> tuple[str, str]:
    lower = filename.lower()
    if lower == "1997_normal_conjunctiva_fig2.jpg":
        return "Reference-1997", "normal_ref"
    if lower == "1997_pale_conjunctiva_fig1.jpg":
        return "Reference-1997", "pale_ref"
    if lower.startswith("confirmed_india_"):
        return "India-Confirmed", "unlabeled"
    if lower.startswith("borderline_india_"):
        return "India-Borderline", "unlabeled"
    if lower.startswith("confirmed_italy_"):
        return "Italy-Confirmed", "unlabeled"
    return "Bangladesh-Mendeley", "unlabeled"


def compute_conjunctiva_erythema(cropped: Image.Image) -> tuple[float, float]:
    """
    Computes mean erythema index R - 0.5*(G + B) over pink/red conjunctival pixels
    inside the cropped guide region so white sclera/spacer pixels do not dilute pallor.
    """
    arr = np.asarray(cropped.convert("RGB"), dtype=np.float32)
    r = arr[:, :, 0]
    g = arr[:, :, 1]
    b = arr[:, :, 2]
    mask = (r >= 60.0) & ((r - g) >= 12.0) & ((r - b) >= 15.0)
    pink_ratio = float(np.mean(mask))
    if np.any(mask):
        erythema = float(np.mean(r[mask] - 0.5 * (g[mask] + b[mask])))
    else:
        erythema = float(np.mean(r - 0.5 * (g + b)))
    return round(erythema, 2), round(pink_ratio, 4)


def quantize_embedding_b64(vec: np.ndarray) -> str:
    clipped = np.clip(np.rint(vec * 127.0), -127, 127).astype(np.int8)
    return base64.b64encode(clipped.tobytes()).decode("ascii")


def build_reference_database(
    sample_dir: Path,
    onnx_out: Path,
    index_out: Path,
) -> None:
    onnx_out.parent.mkdir(parents=True, exist_ok=True)
    embedder = NetraScreenEmbedder(pretrained=True).eval()
    export_embedder_to_onnx(embedder, str(onnx_out))

    session = ort.InferenceSession(str(onnx_out), providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name

    files = sorted(
        f
        for f in sample_dir.iterdir()
        if f.is_file() and f.suffix.lower() in IMAGE_EXTS and not f.name.startswith("2025_")
    )
    if not files:
        raise FileNotFoundError(f"No clinical images found in {sample_dir}")

    records = []
    erythema_vals = []

    for f in files:
        with Image.open(f) as im:
            rgb = im.convert("RGB")
            w, h = rgb.size
            cw, ch = max(1, round(w * 0.65)), max(1, round(h * 0.42))
            sx, sy = max(0, (w - cw) // 2), max(0, (h - ch) // 2)
            cropped = rgb.crop((sx, sy, sx + cw, sy + ch))

            erythema, pink_ratio = compute_conjunctiva_erythema(cropped)
            erythema_vals.append(erythema)

            resized = cropped.resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
            arr = np.asarray(resized, dtype=np.float32) / 255.0
            chw = np.transpose(arr, (2, 0, 1))[None, ...]

        emb = session.run(None, {input_name: chw})[0][0]
        cohort, ref_label = classify_cohort(f.name)
        records.append(
            {
                "id": f.name,
                "cohort": cohort,
                "referenceLabel": ref_label,
                "erythemaIndex": erythema,
                "pinkRatio": pink_ratio,
                "embeddingB64": quantize_embedding_b64(emb),
            }
        )

    payload = {
        "modelVersion": "mobilenetv3-small-embedder-v1",
        "embeddingDim": 576,
        "quantizationScale": 127,
        "inputWidth": INPUT_SIZE,
        "inputHeight": INPUT_SIZE,
        "channelOrder": "RGB",
        "referenceCount": len(records),
        "cohortStats": {
            "erythemaMin": round(float(np.min(erythema_vals)), 2),
            "erythemaP25": round(float(np.percentile(erythema_vals, 25)), 2),
            "erythemaMedian": round(float(np.median(erythema_vals)), 2),
            "erythemaP75": round(float(np.percentile(erythema_vals, 75)), 2),
            "erythemaMax": round(float(np.max(erythema_vals)), 2),
        },
        "records": records,
    }
    index_out.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    size_onnx_kb = onnx_out.stat().st_size / 1024
    size_idx_kb = index_out.stat().st_size / 1024
    print(f"Exported {onnx_out} ({size_onnx_kb:.1f} KB)")
    print(f"Built {index_out} with {len(records)} clinical images ({size_idx_kb:.1f} KB)")
    print(f"Cohort erythema stats: {payload['cohortStats']}")


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    build_reference_database(
        sample_dir=root / "data" / "sample_images",
        onnx_out=root / "app" / "public" / "models" / "netrascreen_embedder.onnx",
        index_out=root / "app" / "public" / "models" / "reference_index.json",
    )


if __name__ == "__main__":
    main()
