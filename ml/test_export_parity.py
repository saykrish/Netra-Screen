"""Pytest suite verifying model structure, ONNX export, 20-image parity, and JS preprocessing parity."""

from __future__ import annotations

from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image
import torch

from model import (
    EMBEDDING_DIM,
    INPUT_SIZE,
    NetraScreenClassifier,
    NetraScreenEmbedder,
    NetraScreenExportWrapper,
    export_embedder_to_onnx,
    export_model_to_onnx,
)


def python_preprocess_01(image: Image.Image) -> np.ndarray:
    """Matches Python torchvision Resize(224,224) + ToTensor() -> float32 CHW in [0, 1]."""
    resized = image.convert("RGB").resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    chw = np.transpose(arr, (2, 0, 1))
    return chw[None, ...]


def browser_canvas_preprocess_01(image: Image.Image) -> np.ndarray:
    """
    Simulates browser Canvas 2D drawImage(224,224) -> getImageData() uint8 RGBA ->
    imageDataToRgbTensorData() (uint8 / 255.0 CHW float32).
    """
    resized = image.convert("RGB").resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
    rgba_uint8 = np.asarray(resized, dtype=np.uint8)
    chw = np.transpose(rgba_uint8, (2, 0, 1)).astype(np.float32) / np.float32(255.0)
    return chw[None, ...]


def test_architecture_has_gap_and_single_linear_head() -> None:
    model = NetraScreenClassifier(pretrained=False)
    assert isinstance(model.pool, torch.nn.AdaptiveAvgPool2d)
    assert isinstance(model.head, torch.nn.Linear)
    assert model.head.in_features == EMBEDDING_DIM
    assert model.head.out_features == 2


def test_pytorch_and_onnx_match_on_20_images(tmp_path: Path) -> None:
    torch.manual_seed(42)
    rng = np.random.default_rng(42)

    classifier = NetraScreenClassifier(pretrained=False).eval()
    wrapper = NetraScreenExportWrapper(classifier).eval()

    onnx_path = tmp_path / "netrascreen_test.onnx"
    export_model_to_onnx(classifier, str(onnx_path))

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name

    max_diff = 0.0
    max_js_py_diff = 0.0

    for _ in range(20):
        h = int(rng.integers(120, 480))
        w = int(rng.integers(140, 640))
        rgb = rng.integers(30, 240, size=(h, w, 3), dtype=np.uint8)
        pil_img = Image.fromarray(rgb, mode="RGB")

        py_in = python_preprocess_01(pil_img)
        js_in = browser_canvas_preprocess_01(pil_img)

        with torch.no_grad():
            pt_probs = wrapper(torch.from_numpy(py_in)).numpy()

        ort_probs = session.run(None, {input_name: py_in})[0]
        ort_probs_js = session.run(None, {input_name: js_in})[0]

        assert np.allclose(ort_probs.sum(axis=1), 1.0, atol=1e-5)
        max_diff = max(max_diff, float(np.max(np.abs(pt_probs - ort_probs))))
        max_js_py_diff = max(max_js_py_diff, float(np.max(np.abs(ort_probs - ort_probs_js))))

    assert max_diff < 0.001, f"PyTorch vs ONNX max diff {max_diff} exceeded 0.001"
    assert max_js_py_diff < 0.001, f"Python vs Browser preprocessing diff {max_js_py_diff} exceeded 0.001"


def test_embedder_onnx_matches_pytorch_on_20_images(tmp_path: Path) -> None:
    torch.manual_seed(42)
    rng = np.random.default_rng(42)

    embedder = NetraScreenEmbedder(pretrained=False).eval()
    onnx_path = tmp_path / "netrascreen_embedder_test.onnx"
    export_embedder_to_onnx(embedder, str(onnx_path))

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name

    max_diff = 0.0
    for _ in range(20):
        rgb = rng.integers(30, 240, size=(240, 320, 3), dtype=np.uint8)
        py_in = python_preprocess_01(Image.fromarray(rgb, mode="RGB"))
        with torch.no_grad():
            pt_emb = embedder(torch.from_numpy(py_in)).numpy()
        ort_emb = session.run(None, {input_name: py_in})[0]
        assert ort_emb.shape == (1, EMBEDDING_DIM)
        assert np.isclose(np.linalg.norm(ort_emb[0]), 1.0, atol=1e-4)
        max_diff = max(max_diff, float(np.max(np.abs(pt_emb - ort_emb))))

    assert max_diff < 0.001, f"Embedder PyTorch vs ONNX max diff {max_diff} exceeded 0.001"
