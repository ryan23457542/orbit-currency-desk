#!/usr/bin/env python3
"""Tests for exact, review-only extraction of source character alpha masks."""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from extract_character_alpha_masks import CHARACTERS, STATUS, extract_one


class CharacterAlphaExtractionTests(unittest.TestCase):
    def test_soft_alpha_and_binary_support_are_preserved_without_filling_gaps(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / "source.webp"
            image = Image.new("RGBA", (5, 3), (20, 40, 60, 0))
            pixels = image.load()
            pixels[0, 0] = (255, 0, 0, 255)
            pixels[1, 0] = (0, 255, 0, 128)
            pixels[4, 2] = (0, 0, 255, 1)
            image.save(source, format="WEBP", lossless=True)
            output = root / "review"
            record = extract_one(root, "Test", Path("source.webp"), output)

            with Image.open(output / "Test-alpha.png") as saved:
                self.assertEqual(list(saved.getdata()), list(image.getchannel("A").getdata()))
            with Image.open(output / "Test-mask.png") as saved:
                self.assertEqual(list(saved.getdata()), [
                    255 if value > 0 else 0 for value in image.getchannel("A").getdata()
                ])
            with Image.open(output / "Test-mask-alpha-gt-16.png") as saved:
                self.assertEqual(list(saved.getdata()), [
                    255 if value > 16 else 0 for value in image.getchannel("A").getdata()
                ])
            with Image.open(output / "Test-preview-alpha-gt-16.png") as saved:
                self.assertEqual(saved.size, image.size)
            with Image.open(output / "Test-preview-light.png") as saved:
                self.assertEqual(saved.mode, "RGB")
                self.assertEqual(saved.size, image.size)
                self.assertEqual(saved.getpixel((2, 1)), (245, 245, 245))
                self.assertEqual(saved.getpixel((0, 0)), (255, 0, 0))
            with Image.open(output / "Test-preview-dark.png") as saved:
                self.assertEqual(saved.mode, "RGB")
                self.assertEqual(saved.size, image.size)
                self.assertEqual(saved.getpixel((2, 1)), (32, 32, 32))
                self.assertEqual(saved.getpixel((0, 0)), (255, 0, 0))
            self.assertEqual(record["alpha_pixels"]["transparent"], 12)
            self.assertEqual(record["alpha_pixels"]["partially_transparent"], 2)
            self.assertEqual(record["alpha_pixels"]["threshold_gt_16_support"], 2)
            self.assertEqual(record["alpha_pixels"]["threshold_gt_16_removed_from_exact_support"], 1)
            self.assertEqual(record["alpha_pixels"]["threshold_gt_16_removed_fraction_of_exact_support"], 0.33333333)
            self.assertEqual(record["nontransparent_bbox_xyxy"], [0, 0, 5, 3])

    def test_actual_character_sources_extract_with_native_dimensions(self) -> None:
        # This integration check runs in the repository CI where source art exists.
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp)
            for name, source in CHARACTERS.items():
                record = extract_one(ROOT, name, source, output)
                with Image.open(ROOT / source) as original:
                    self.assertEqual(record["dimensions"]["width"], original.width)
                    self.assertEqual(record["dimensions"]["height"], original.height)
                    original_alpha = original.convert("RGBA").getchannel("A")
                with Image.open(output / f"{name}-alpha.png") as saved:
                    self.assertEqual(list(saved.getdata()), list(original_alpha.getdata()))
                with Image.open(output / f"{name}-mask.png") as saved:
                    self.assertEqual(saved.size, original_alpha.size)
                self.assertEqual(record["approval"], "PENDING_HUMAN_REVIEW")

    def test_manifest_policy_constants_remain_review_only(self) -> None:
        self.assertEqual(STATUS, "REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED")


if __name__ == "__main__":
    unittest.main()
