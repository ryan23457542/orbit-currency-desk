#!/usr/bin/env python3
"""Tests for hardware-aware SAM2 inference precision selection."""
from __future__ import annotations

import unittest
from contextlib import nullcontext
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from sam2_inference_context import autocast_context, select_autocast_dtype


class FakeCuda:
    def __init__(self, supports_native_bfloat16: bool) -> None:
        self.supports_native_bfloat16 = supports_native_bfloat16
        self.queried_emulation = []

    def is_bf16_supported(self, including_emulation: bool = True) -> bool:
        self.queried_emulation.append(including_emulation)
        return self.supports_native_bfloat16 or including_emulation


class FakeTorch:
    bfloat16 = "bf16"
    float16 = "fp16"

    def __init__(self, supports_native_bfloat16: bool = True) -> None:
        self.cuda = FakeCuda(supports_native_bfloat16)
        self.calls = []

    def autocast(self, *, device_type: str, dtype: str):
        self.calls.append((device_type, dtype))
        return nullcontext((device_type, dtype))


class Sam2InferenceContextTests(unittest.TestCase):
    def test_cuda_prefers_native_bfloat16_when_supported(self) -> None:
        torch = FakeTorch(supports_native_bfloat16=True)
        self.assertEqual(select_autocast_dtype(torch, "cuda"), "bf16")
        self.assertEqual(torch.cuda.queried_emulation, [False])
        with autocast_context(torch, "cuda", "bf16") as context:
            self.assertEqual(context, ("cuda", "bf16"))
        self.assertEqual(torch.calls, [("cuda", "bf16")])

    def test_t4_emulated_bfloat16_falls_back_to_float16(self) -> None:
        # T4 can create BF16 tensors through emulation but has no native BF16 hardware.
        torch = FakeTorch(supports_native_bfloat16=False)
        self.assertEqual(select_autocast_dtype(torch, "cuda:0"), "fp16")
        self.assertEqual(torch.cuda.queried_emulation, [False])
        with autocast_context(torch, "cuda:0", "fp16") as context:
            self.assertEqual(context, ("cuda", "fp16"))
        self.assertEqual(torch.calls, [("cuda", "fp16")])

    def test_cpu_keeps_full_precision_without_autocast(self) -> None:
        torch = FakeTorch()
        self.assertIsNone(select_autocast_dtype(torch, "cpu"))
        with autocast_context(torch, "cpu") as context:
            self.assertIsNone(context)
        self.assertEqual(torch.calls, [])


if ( __name__ == "__main__" ):
    unittest.main()
