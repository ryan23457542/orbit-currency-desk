#!/usr/bin/env python3
"""Regression tests for alpha-aware SAM2 input preparation."""
from __future__ import annotations

import unittest
from pathlib import Path
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from sam2_image_utils import constrain_mask_to_alpha, prepare_model_rgb


class Sam2ImageUtilsTests(unittest.TestCase):
    def test_transparent_pixels_are_composited_to_neutral_gray(self) -> None:
        image = Image.new("RGBA", (3, 1))
        image.putdata([(240, 20, 10, 0), (240, 20, 10, 128), (240, 20, 10, 255)])
        rgb, support = prepare_model_rgb(image)
        self.assertEqual(rgb.tolist(), [[[127, 127, 127], [184, 73, 68], [240, 20, 10]]])
        self.assertEqual(support.tolist(), [[False, True, True]])

    def test_hidden_rgb_under_zero_alpha_does_not_change_model_input(self) -> None:
        first = Image.new("RGBA", (1, 1), (0, 0, 0, 0))
        second = Image.new("RGBA", (1, 1), (255, 20, 190, 0))
        first_rgb, _ = prepare_model_rgb(first)
        second_rgb, _ = prepare_model_rgb(second)
        np.testing.assert_array_equal(first_rgb, second_rgb)
        self.assertEqual(first_rgb.tolist(), [[[127, 127, 127]]])

    def test_mask_is_clipped_only_where_source_is_fully_transparent(self) -> None:
        predicted = np.array([[1, 1, 1, 0]], dtype=np.uint8)
        alpha_support = np.array([[0, 1, 1, 0]], dtype=bool)
        result = constrain_mask_to_alpha(predicted, alpha_support)
        self.assertEqual(result.tolist(), [[False, True, True, False]])

    def test_mask_and_alpha_dimensions_must_match(self) -> None:
        with self.assertRaisesRegex(ValueError, "identical dimensions"):
            constrain_mask_to_alpha(np.ones((2, 2)), np.ones((2, 3)))


if __name__ == "__main__":
    unittest.main()
