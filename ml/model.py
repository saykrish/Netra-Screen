"""MobileNetV3-Small classifier, feature embedder, and ONNX export wrappers for NetraScreen."""

from __future__ import annotations

import os
from pathlib import Path
import onnx
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision.models import MobileNet_V3_Small_Weights, mobilenet_v3_small

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)
INPUT_SIZE = 224
EMBEDDING_DIM = 576
CLASS_ORDER = ["non_anemic", "anemic"]


class NetraScreenClassifier(nn.Module):
    """Pretrained MobileNetV3-Small backbone with global average pooling + 1 linear layer."""

    def __init__(self, pretrained: bool = True, num_classes: int = 2) -> None:
        super().__init__()
        weights = MobileNet_V3_Small_Weights.DEFAULT if pretrained else None
        backbone = mobilenet_v3_small(weights=weights)
        self.features = backbone.features
        self.pool = nn.AdaptiveAvgPool2d(1)
        self.head = nn.Linear(EMBEDDING_DIM, num_classes)

    def forward_features(self, x: torch.Tensor) -> torch.Tensor:
        return self.features(x)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        feat = self.features(x)
        pooled = self.pool(feat).flatten(1)
        return self.head(pooled)


class NetraScreenExportWrapper(nn.Module):
    """
    Wraps NetraScreenClassifier for ONNX export with ImageNet normalization
    and Softmax embedded inside the graph.

    Expected input: float32 tensor of shape (N, 3, 224, 224) in RGB order, scaled [0, 1].
    Output: float32 tensor of shape (N, 2) with class probabilities [P(non_anemic), P(anemic)].
    """

    def __init__(self, classifier: NetraScreenClassifier) -> None:
        super().__init__()
        self.classifier = classifier
        mean = torch.tensor(IMAGENET_MEAN, dtype=torch.float32).view(1, 3, 1, 1)
        std = torch.tensor(IMAGENET_STD, dtype=torch.float32).view(1, 3, 1, 1)
        self.register_buffer("mean", mean)
        self.register_buffer("std", std)

    def forward(self, x_01: torch.Tensor) -> torch.Tensor:
        x_norm = (x_01 - self.mean) / self.std
        logits = self.classifier(x_norm)
        return F.softmax(logits, dim=1)


class NetraScreenEmbedder(nn.Module):
    """
    Pretrained MobileNetV3-Small feature extractor with embedded ImageNet normalization
    and L2-normalized 576-dim global average pooled embedding output.

    Expected input: float32 tensor of shape (N, 3, 224, 224) in RGB order, scaled [0, 1].
    Output: float32 tensor of shape (N, 576) unit-norm embeddings.
    """

    def __init__(self, pretrained: bool = True) -> None:
        super().__init__()
        weights = MobileNet_V3_Small_Weights.DEFAULT if pretrained else None
        backbone = mobilenet_v3_small(weights=weights)
        self.features = backbone.features
        self.pool = nn.AdaptiveAvgPool2d(1)
        mean = torch.tensor(IMAGENET_MEAN, dtype=torch.float32).view(1, 3, 1, 1)
        std = torch.tensor(IMAGENET_STD, dtype=torch.float32).view(1, 3, 1, 1)
        self.register_buffer("mean", mean)
        self.register_buffer("std", std)

    def forward(self, x_01: torch.Tensor) -> torch.Tensor:
        x_norm = (x_01 - self.mean) / self.std
        feat = self.features(x_norm)
        pooled = self.pool(feat).flatten(1)
        return F.normalize(pooled, p=2, dim=1)


def _save_single_file_onnx(onnx_path: str) -> None:
    """Ensures external tensor weights (if any) are consolidated into a single .onnx file."""
    path = Path(onnx_path)
    data_sidecar = Path(f"{onnx_path}.data")
    if data_sidecar.exists():
        model = onnx.load(str(path), load_external_data=True)
        onnx.save_model(model, str(path), save_as_external_data=False)
        os.remove(data_sidecar)


def export_model_to_onnx(
    classifier: NetraScreenClassifier,
    onnx_path: str,
) -> None:
    """Exports the wrapped classifier to a single self-contained ONNX file."""
    classifier.eval()
    wrapper = NetraScreenExportWrapper(classifier).eval()
    dummy = torch.rand(1, 3, INPUT_SIZE, INPUT_SIZE, dtype=torch.float32)

    torch.onnx.export(
        wrapper,
        dummy,
        onnx_path,
        input_names=["input_rgb_01"],
        output_names=["probabilities"],
        dynamic_shapes={"x_01": {0: torch.export.Dim("batch")}},
        opset_version=18,
    )
    _save_single_file_onnx(onnx_path)


def export_embedder_to_onnx(
    embedder: NetraScreenEmbedder,
    onnx_path: str,
) -> None:
    """Exports the L2-normalized feature embedder to a single self-contained ONNX file."""
    embedder.eval()
    dummy = torch.rand(1, 3, INPUT_SIZE, INPUT_SIZE, dtype=torch.float32)

    torch.onnx.export(
        embedder,
        dummy,
        onnx_path,
        input_names=["input_rgb_01"],
        output_names=["embedding"],
        dynamic_shapes={"x_01": {0: torch.export.Dim("batch")}},
        opset_version=18,
    )
    _save_single_file_onnx(onnx_path)
