#!/usr/bin/env python3
"""Regression tests for strict SAM2 source-pixel prompt validation."""
import json
import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from sam2_prompt_validation import load_prompts


class PromptValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "prompts.json"
        self.characters = {
            "orbi": {"point_coords": [[12, 20], [100, 110]], "point_labels": [1, 0], "box": None}
        }

    def tearDown(self):
        self.temp.cleanup()

    def write(self, prompt):
        self.path.write_text(json.dumps({"schema_version": 1, "characters": {"orbi": prompt}}), encoding="utf-8")

    def test_accepts_valid_positive_and_negative_source_pixel_points(self):
        self.write(self.characters["orbi"])
        self.assertEqual(load_prompts(self.path, "orbi", 200, 200)["point_labels"], [1, 0])

    def test_accepts_a_valid_box_without_points(self):
        self.write({"point_coords": [], "point_labels": [], "box": [1, 2, 190, 199]})
        self.assertEqual(load_prompts(self.path, "orbi", 200, 200)["box"], [1, 2, 190, 199])

    def test_rejects_negative_only_points_without_a_box(self):
        self.write({"point_coords": [[10, 10]], "point_labels": [0], "box": None})
        with self.assertRaisesRegex(ValueError, "at least one positive point"):
            load_prompts(self.path, "orbi", 200, 200)

    def test_rejects_boolean_or_non_binary_labels(self):
        for label in (True, 2, -1, "1"):
            with self.subTest(label=label):
                self.write({"point_coords": [[10, 10]], "point_labels": [label], "box": None})
                with self.assertRaisesRegex(ValueError, "label 0"):
                    load_prompts(self.path, "orbi", 200, 200)

    def test_rejects_non_finite_non_numeric_and_extremely_large_coordinates(self):
        for point in ([[float("nan"), 10]], [[float("inf"), 10]], [["10", 10]], [[True, 10]], [[10 ** 1000, 10]]):
            with self.subTest(point=point):
                self.write({"point_coords": point, "point_labels": [1], "box": None})
                with self.assertRaisesRegex(ValueError, "finite numeric"):
                    load_prompts(self.path, "orbi", 200, 200)

    def test_rejects_out_of_bounds_points_and_invalid_boxes(self):
        self.write({"point_coords": [[200, 10]], "point_labels": [1], "box": None})
        with self.assertRaisesRegex(ValueError, "outside source image bounds"):
            load_prompts(self.path, "orbi", 200, 200)
        self.write({"point_coords": [], "point_labels": [], "box": [10, 10, 10, 20]})
        with self.assertRaisesRegex(ValueError, "box must be"):
            load_prompts(self.path, "orbi", 200, 200)

    def test_rejects_boolean_schema_version(self):
        self.path.write_text(json.dumps({"schema_version": True, "characters": {"orbi": self.characters["orbi"]}}), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "schema_version: 1"):
            load_prompts(self.path, "orbi", 200, 200)

    def test_rejects_missing_or_malformed_character_prompt(self):
        self.write({"point_coords": [], "point_labels": [], "box": None})
        with self.assertRaisesRegex(ValueError, "provide positive"):
            load_prompts(self.path, "orbi", 200, 200)
        with self.assertRaisesRegex(ValueError, "Missing prompt entry"):
            load_prompts(self.path, "milo", 200, 200)


if __name__ == "__main__":
    unittest.main()
