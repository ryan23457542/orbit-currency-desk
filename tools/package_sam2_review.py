#!/usr/bin/env python3
"""Validate and package a complete, review-only ORBIT SAM2 output directory."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path

CHARACTERS = {"orbi", "milo", "tiko", "nora"}
BACKGROUNDS = {"checker", "light", "dark"}
SHA256 = re.compile(r"^[0-9a-f]{64}$")


def digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def contained_file(root: Path, value: str) -> Path:
    candidate = Path(value)
    if not candidate.is_absolute():
        candidate = root / candidate
    resolved = candidate.resolve(strict=True)
    if not resolved.is_relative_to(root.resolve()):
        raise ValueError(f"Review output path escapes the package directory: {value}")
    if not resolved.is_file():
        raise ValueError(f"Review output is not a regular file: {value}")
    return resolved


def validate(root: Path) -> tuple[dict, list[Path]]:
    manifest_path = root / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("schema_version") != 1:
        raise ValueError("Unsupported SAM2 review manifest schema.")
    if manifest.get("status") != "REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED":
        raise ValueError("Manifest status must remain review-required and not production-approved.")
    for field in ("checkpoint_sha256", "prompt_file_sha256"):
        if not SHA256.fullmatch(str(manifest.get(field, ""))):
            raise ValueError(f"Manifest {field} must be a lowercase SHA-256 digest.")
    characters = manifest.get("characters")
    if not isinstance(characters, dict) or set(characters) != CHARACTERS:
        raise ValueError("Manifest must contain exactly orbi, milo, tiko, and nora.")
    included = [manifest_path]
    for character_id in sorted(CHARACTERS):
        entry = characters[character_id]
        if entry.get("review_status") != "PENDING_HUMAN_REVIEW":
            raise ValueError(f"{character_id}: review status must remain pending human review.")
        if not SHA256.fullmatch(str(entry.get("source_sha256", ""))):
            raise ValueError(f"{character_id}: source asset SHA-256 is invalid.")
        candidates = entry.get("candidates")
        if not isinstance(candidates, list) or len(candidates) != 3:
            raise ValueError(f"{character_id}: expected exactly three SAM2 candidates.")
        for candidate in candidates:
            if candidate.get("human_decision") != "PENDING":
                raise ValueError(f"{character_id}: candidate decision must remain PENDING.")
            mask = contained_file(root, candidate["mask_path"])
            if digest(mask) != candidate.get("mask_sha256"):
                raise ValueError(f"{character_id}: mask SHA-256 mismatch: {mask.name}")
            included.append(mask)
            overlays = candidate.get("overlays")
            if not isinstance(overlays, dict) or set(overlays) != BACKGROUNDS:
                raise ValueError(f"{character_id}: each candidate needs checker/light/dark overlays.")
            for background in sorted(BACKGROUNDS):
                overlay = contained_file(root, overlays[background])
                included.append(overlay)
    return manifest, included


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True, help="SAM2 runner output directory")
    parser.add_argument("--output", type=Path, required=True, help="ZIP path to create")
    args = parser.parse_args()
    root = args.input.resolve(strict=True)
    if not root.is_dir():
        raise SystemExit(f"Input is not a directory: {root}")
    try:
        manifest, files = validate(root)
        output = args.output.resolve()
        if output == root or root in output.parents:
            raise ValueError("ZIP output must be outside the SAM2 input directory.")
        output.parent.mkdir(parents=True, exist_ok=True)
        readme = (
            "ORBIT SAM2.1 review-only output\\n"
            "All 12 candidates remain PENDING. No mask is production-approved.\\n"
            "Inspect every character/candidate on checker, light, and dark backgrounds.\\n"
            "Preserve original silhouette, details, transparency, and intentional colored rim lighting.\\n"
            "A model score or geometric statistic is not a quality verdict.\\n"
        )
        with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            archive.write(root / "manifest.json", "manifest.json")
            for path in sorted(set(files) - {root / "manifest.json"}):
                archive.write(path, path.relative_to(root).as_posix())
            archive.writestr("REVIEW-INSTRUCTIONS.txt", readme)
    except (KeyError, TypeError, ValueError, OSError, json.JSONDecodeError) as exc:
        raise SystemExit(f"Cannot package SAM2 review output: {exc}") from exc
    print(f"Validated {len(CHARACTERS)} characters and 12 pending candidates.")
    print(f"Packaged {len(set(files))} review files: {output}")
    print("No candidate was approved or marked production-ready.")


if __name__ == "__main__":
    main()
