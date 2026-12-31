"""Select a supported mixed-precision context for SAM2 inference."""
from __future__ import annotations

from contextlib import nullcontext
from typing import Any


def select_autocast_dtype(torch_module: Any, device: str) -> Any | None:
    """Use native BF16 only on hardware that accelerates it; otherwise CUDA FP16 or CPU FP32."""
    if not device.startswith("cuda"):
        return None
    cuda_module = getattr(torch_module, "cuda", None)
    supports_bfloat16 = getattr(cuda_module, "is_bf16_supported", None)
    # PyTorch defaults including_emulation=True. Older GPUs such as Tesla T4
    # can create BF16 tensors through emulation but lack native BF16 Tensor Cores.
    if callable(supports_bfloat16) and supports_bfloat16(including_emulation=False):
        return torch_module.bfloat16
    return torch_module.float16


def autocast_context(torch_module: Any, device: str, dtype: Any | None = None):
    """Create a fresh autocast context; CPU inference remains full precision."""
    if not device.startswith("cuda"):
        return nullcontext()
    selected_dtype = dtype if dtype is not None else select_autocast_dtype(torch_module, device)
    return torch_module.autocast(device_type="cuda", dtype=selected_dtype)
