"""Strict, dependency-free validation for source-pixel SAM2 prompts."""
from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any


def _finite_number(value: Any) -> bool:
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        return False
    try:
        return math.isfinite(value)
    except (OverflowError, TypeError):
        return False


def load_prompts(path: Path, character_id: str, width: int, height: int) -> dict:
    """Load one character's prompt and reject malformed or non-actionable input."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        raise ValueError(f"Cannot read prompt JSON: {exc}") from exc

    if not isinstance(data, dict) or type(data.get("schema_version")) is not int or data["schema_version"] != 1:
        raise ValueError("Prompt file must declare schema_version: 1.")
    characters = data.get("characters")
    if not isinstance(characters, dict):
        raise ValueError("Prompt file must contain a characters object.")
    item = characters.get(character_id)
    if not isinstance(item, dict):
        raise ValueError(f"Missing prompt entry for {character_id}.")

    points = item.get("point_coords", [])
    labels = item.get("point_labels", [])
    box = item.get("box")
    if not isinstance(points, list) or not isinstance(labels, list):
        raise ValueError(f"{character_id}: point_coords and point_labels must be arrays.")
    if len(points) != len(labels):
        raise ValueError(f"{character_id}: point_labels must match point_coords.")
    for index, point in enumerate(points):
        if (not isinstance(point, list) or len(point) != 2
                or not all(_finite_number(value) for value in point)):
            raise ValueError(f"{character_id}: point {index} must contain two finite numeric coordinates.")
        x, y = point
        if not (0 <= x < width and 0 <= y < height):
            raise ValueError(f"{character_id}: point {index} is outside source image bounds.")
    for index, label in enumerate(labels):
        if type(label) is not int or label not in (0, 1):
            raise ValueError(f"{character_id}: point label {index} must be integer 0 or 1.")

    if box is not None:
        if (not isinstance(box, list) or len(box) != 4
                or not all(_finite_number(value) for value in box)):
            raise ValueError(f"{character_id}: box must contain four finite numeric coordinates.")
        x1, y1, x2, y2 = box
        if not (0 <= x1 < x2 <= width and 0 <= y1 < y2 <= height):
            raise ValueError(f"{character_id}: box must be [x1,y1,x2,y2] within source bounds.")

    if not points and box is None:
        raise ValueError(f"{character_id}: provide positive/negative points or a box.")
    if points and 1 not in labels and box is None:
        raise ValueError(f"{character_id}: at least one positive point is required when no box is provided.")
    return item
