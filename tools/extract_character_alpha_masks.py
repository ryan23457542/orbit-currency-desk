#!/usr/bin/env python3
"""Extract review-only character masks from the source WebP alpha channels.

This is a CPU-only alternative to SAM2 for artwork that already has an alpha
channel. It never edits production assets and never marks a mask approved.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw

CHARACTERS = {
    "Orbi": Path("assets/characters/Orbi/Orbi.webp"),
    "Milo": Path("assets/characters/Milo/Milo.webp"),
    "Tiko": Path("assets/characters/Tiko/Tiko.webp"),
    "Nora": Path("assets/characters/Nora/Nora.webp"),
}
STATUS = "REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED"


def checkerboard(size: tuple[int, int], cell: int = 24) -> Image.Image:
    width, height = size
    canvas = Image.new("RGB", size, (238, 238, 238))
    draw = ImageDraw.Draw(canvas)
    for y in range(0, height, cell):
        for x in range(0, width, cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(190, 190, 190))
    return canvas


def extract_one(root: Path, name: str, source_rel: Path, output: Path) -> dict:
    source_path = root / source_rel
    if not source_path.is_file():
        raise FileNotFoundError(f"Missing source artwork: {source_path}")

    with Image.open(source_path) as opened:
        rgba = opened.convert("RGBA")
    alpha = rgba.getchannel("A")
    histogram = alpha.histogram()
    transparent = histogram[0]
    semitransparent = sum(histogram[1:255])
    opaque = histogram[255]
    bbox = alpha.getbbox()
    total = rgba.width * rgba.height
    threshold_support_pixels = sum(histogram[17:])
    removed_by_threshold = total - transparent - threshold_support_pixels

    output.mkdir(parents=True, exist_ok=True)
    soft_path = output / f"{name}-alpha.png"
    binary_path = output / f"{name}-mask.png"
    threshold_path = output / f"{name}-mask-alpha-gt-16.png"
    preview_path = output / f"{name}-preview.png"
    threshold_preview_path = output / f"{name}-preview-alpha-gt-16.png"
    light_preview_path = output / f"{name}-preview-light.png"
    dark_preview_path = output / f"{name}-preview-dark.png"

    # Keep both the exact soft alpha and a binary support mask. No morphology,
    # hole filling, threshold tuning, or RGB-based segmentation is applied.
    alpha.save(soft_path)
    binary = alpha.point(lambda value: 255 if value > 0 else 0, mode="L")
    binary.save(binary_path)
    # A separate conservative candidate suppresses very faint alpha noise.
    # Keep the original soft channel untouched and expose this threshold for
    # human comparison; it is not an approval or an automatic cleanup rule.
    threshold_mask = alpha.point(lambda value: 255 if value > 16 else 0, mode="L")
    threshold_mask.save(threshold_path)
    threshold_alpha = alpha.point(lambda value: value if value > 16 else 0, mode="L")
    preview = checkerboard(rgba.size)
    preview.paste(rgba.convert("RGB"), mask=alpha)
    preview.save(preview_path)
    threshold_preview = checkerboard(rgba.size)
    threshold_preview.paste(rgba.convert("RGB"), mask=threshold_alpha)
    threshold_preview.save(threshold_preview_path)

    # Solid light and dark backgrounds expose edge halos and contrast loss
    # that can be difficult to judge on a checkerboard alone.
    rgb = rgba.convert("RGB")
    light_preview = Image.new("RGB", rgba.size, (245, 245, 245))
    light_preview.paste(rgb, mask=alpha)
    light_preview.save(light_preview_path)
    dark_preview = Image.new("RGB", rgba.size, (32, 32, 32))
    dark_preview.paste(rgb, mask=alpha)
    dark_preview.save(dark_preview_path)

    width, height = rgba.size
    total = width * height
    return {
        "character": name,
        "source": source_rel.as_posix(),
        "dimensions": {"width": width, "height": height},
        "alpha_pixels": {
            "transparent": transparent,
            "partially_transparent": semitransparent,
            "opaque": opaque,
            "nontransparent": total - transparent,
            "total": total,
            "nontransparent_fraction": round((total - transparent) / total, 8),
            "threshold_gt_16_support": threshold_support_pixels,
            "threshold_gt_16_removed_from_exact_support": removed_by_threshold,
            "threshold_gt_16_removed_fraction_of_exact_support": round(removed_by_threshold / max(1, total - transparent), 8),
        },
        "nontransparent_bbox_xyxy": list(bbox) if bbox else None,
        "outputs": {
            "soft_alpha": soft_path.name,
            "binary_mask_alpha_gt_zero": binary_path.name,
            "threshold_candidate_mask_alpha_gt_16": threshold_path.name,
            "checkerboard_preview": preview_path.name,
            "threshold_candidate_preview_alpha_gt_16": threshold_preview_path.name,
            "light_background_preview": light_preview_path.name,
            "dark_background_preview": dark_preview_path.name,
        },
        "mask_source": "original_webp_alpha_channel",
        "approval": "PENDING_HUMAN_REVIEW",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd(),
                        help="repository root (default: current directory)")
    parser.add_argument("--output", type=Path,
                        default=Path("artifacts/character-alpha-review"),
                        help="review output directory; must not be inside production character assets")
    args = parser.parse_args()

    root = args.root.resolve()
    output = args.output if args.output.is_absolute() else root / args.output
    output = output.resolve()
    production_assets = (root / "assets/characters").resolve()
    if output == production_assets or production_assets in output.parents:
        parser.error("output must not be inside assets/characters (production artwork)")
    if output == root:
        parser.error("output must be a dedicated review directory, not the repository root")

    entries = [extract_one(root, name, source, output) for name, source in CHARACTERS.items()]
    manifest = {
        "schema_version": 1,
        "status": STATUS,
        "method": "lossless extraction of existing WebP alpha channel; CPU only",
        "threshold": {
            "exact_support": "alpha > 0",
            "noise_suppression_candidate": "alpha > 16 (strict); compare visually with exact support",
        },
        "postprocessing": "none; threshold candidate is a separate review output",
        "production_assets_modified": False,
        "characters": entries,
    }
    manifest_path = output / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": STATUS,
        "output": str(output),
        "manifest": str(manifest_path),
        "characters": [
            {
                "character": item["character"],
                "dimensions": item["dimensions"],
                "transparent": item["alpha_pixels"]["transparent"],
                "partially_transparent": item["alpha_pixels"]["partially_transparent"],
                "opaque": item["alpha_pixels"]["opaque"],
                "bbox": item["nontransparent_bbox_xyxy"],
            }
            for item in entries
        ],
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
