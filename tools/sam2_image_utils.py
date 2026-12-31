"""Alpha-aware preprocessing for ORBIT's review-only SAM2 pipeline."""
from __future__ import annotations

import numpy as np
from PIL import Image


def prepare_model_rgb(source: Image.Image, background: int = 127) -> tuple[np.ndarray, np.ndarray]:
    """Composite RGBA artwork onto neutral gray and return its nonzero-alpha support.

    SAM2 accepts RGB input only. Converting RGBA directly to RGB discards alpha
    and can expose arbitrary RGB values stored under transparent pixels. This
    explicit composite keeps the model input deterministic while retaining the
    original alpha support for constraining predicted masks.
    """
    if not 0 <= background <= 255:
        raise ValueError("background must be an integer from 0 to 255")
    rgba = source.convert("RGBA")
    rgb = np.asarray(rgba.convert("RGB"), dtype=np.uint16)
    alpha = np.asarray(rgba.getchannel("A"), dtype=np.uint16)
    alpha_3d = alpha[:, :, None]
    background_rgb = np.full(rgb.shape, background, dtype=np.uint16)
    composited = (
        rgb * alpha_3d + background_rgb * (255 - alpha_3d) + 127
    ) // 255
    return composited.astype(np.uint8), alpha > 0


def constrain_mask_to_alpha(mask: np.ndarray, alpha_support: np.ndarray) -> np.ndarray:
    """Prevent a candidate mask from selecting fully transparent source pixels."""
    binary = np.asarray(mask).astype(bool)
    support = np.asarray(alpha_support, dtype=bool)
    if binary.shape != support.shape:
        raise ValueError("mask and source alpha support must have identical dimensions")
    return binary & support
