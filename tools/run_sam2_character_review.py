#!/usr/bin/env python3
"""Run source-matched SAM2.1 image segmentation for ORBIT character assets.

This tool is deliberately review-only: it emits every SAM2 candidate mask and
visual overlays, but never chooses or approves a production mask.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageDraw
from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor
from sam2_image_utils import constrain_mask_to_alpha, prepare_model_rgb
from sam2_inference_context import autocast_context, select_autocast_dtype
from sam2_prompt_validation import load_prompts

ROOT = Path(__file__).resolve().parents[1]
ASSETS = {
    "orbi": ROOT / "assets/characters/Orbi/Orbi.webp",
    "milo": ROOT / "assets/characters/Milo/Milo.webp",
    "tiko": ROOT / "assets/characters/Tiko/Tiko.webp",
    "nora": ROOT / "assets/characters/Nora/Nora.webp",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def make_overlay(source: Image.Image, mask: np.ndarray, background: str) -> Image.Image:
    rgba = source.convert("RGBA")
    w, h = rgba.size
    if background == "checker":
        base = Image.new("RGBA", (w, h), (238, 238, 238, 255))
        tile = 32
        draw = ImageDraw.Draw(base)
        for y in range(0, h, tile):
            for x in range(0, w, tile):
                if (x // tile + y // tile) % 2:
                    draw.rectangle((x, y, x + tile - 1, y + tile - 1), fill=(195, 195, 195, 255))
    else:
        color = (250, 250, 250, 255) if background == "light" else (28, 30, 34, 255)
        base = Image.new("RGBA", (w, h), color)
    base.alpha_composite(rgba)
    tint = np.zeros((h, w, 4), dtype=np.uint8)
    tint[mask] = (20, 210, 150, 145)
    base.alpha_composite(Image.fromarray(tint, "RGBA"))
    return base.convert("RGB")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prompts", type=Path, required=True, help="JSON with source-pixel prompts for all four characters")
    parser.add_argument("--checkpoint", type=Path, required=True, help="Official SAM2.1 checkpoint file")
    parser.add_argument("--config", default="configs/sam2.1/sam2.1_hiera_l.yaml")
    parser.add_argument("--output", type=Path, default=Path("artifacts/sam2-review"))
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()

    if not args.checkpoint.is_file():
        raise SystemExit(f"Checkpoint not found: {args.checkpoint}")
    if args.device.startswith("cuda") and not torch.cuda.is_available():
        raise SystemExit("CUDA requested but unavailable; use a supported GPU environment.")
    # Validate every source asset and prompt before loading the model or spending GPU time.
    validated_prompts = {}
    for character_id, asset_path in ASSETS.items():
        if not asset_path.is_file():
            raise SystemExit(f"Production asset missing: {asset_path}")
        with Image.open(asset_path) as source_image:
            width, height = source_image.size
        validated_prompts[character_id] = load_prompts(args.prompts, character_id, width, height)

    autocast_dtype = select_autocast_dtype(torch, args.device)
    autocast_dtype_name = None if autocast_dtype is None else str(autocast_dtype).removeprefix("torch.")
    args.output.mkdir(parents=True, exist_ok=True)
    predictor = SAM2ImagePredictor(build_sam2(args.config, str(args.checkpoint), device=args.device))
    manifest = {
        "schema_version": 1,
        "status": "REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED",
        "model": "Meta SAM2.1",
        "config": args.config,
        "checkpoint": str(args.checkpoint),
        "checkpoint_sha256": sha256(args.checkpoint),
        "device": args.device,
        "autocast_dtype": autocast_dtype_name,
        "prompt_file_sha256": sha256(args.prompts),
        "characters": {},
    }

    for character_id, asset_path in ASSETS.items():
        source = Image.open(asset_path).convert("RGBA")
        width, height = source.size
        prompt = validated_prompts[character_id]
        # Explicitly composite transparency; direct RGBA-to-RGB conversion drops alpha.
        rgb, alpha_support = prepare_model_rgb(source)
        kwargs = {"multimask_output": True}
        if prompt.get("point_coords"):
            kwargs["point_coords"] = np.asarray(prompt["point_coords"], dtype=np.float32)
            kwargs["point_labels"] = np.asarray(prompt["point_labels"], dtype=np.int32)
        if prompt.get("box") is not None:
            kwargs["box"] = np.asarray(prompt["box"], dtype=np.float32)
        # Match Meta’s inference guidance: autocast both image embedding and prediction.
        with torch.inference_mode(), autocast_context(torch, args.device, autocast_dtype):
            predictor.set_image(rgb)
            masks, scores, _ = predictor.predict(**kwargs)

        char_dir = args.output / character_id
        char_dir.mkdir(parents=True, exist_ok=True)
        candidates = []
        for index, (mask, score) in enumerate(zip(masks, scores)):
            # Never select fully transparent pixels; retain partially transparent rim pixels.
            binary = constrain_mask_to_alpha(mask, alpha_support)
            mask_path = char_dir / f"candidate-{index}.png"
            Image.fromarray(binary.astype(np.uint8) * 255, "L").save(mask_path)
            overlays = {}
            for background in ("checker", "light", "dark"):
                overlay_path = char_dir / f"candidate-{index}-{background}.png"
                make_overlay(source, binary, background).save(overlay_path)
                overlays[background] = str(overlay_path)
            ys, xs = np.where(binary)
            candidates.append({
                "candidate": index,
                "model_score": float(score),
                "mask_path": str(mask_path),
                "mask_sha256": sha256(mask_path),
                "dimensions": {"width": width, "height": height},
                "foreground_pixels": int(binary.sum()),
                "foreground_bounds": None if not len(xs) else {
                    "x": int(xs.min()), "y": int(ys.min()),
                    "width": int(xs.max() - xs.min() + 1),
                    "height": int(ys.max() - ys.min() + 1),
                },
                "overlays": overlays,
                "human_decision": "PENDING",
            })
        manifest["characters"][character_id] = {
            "source_asset": str(asset_path),
            "source_sha256": sha256(asset_path),
            "dimensions": {"width": width, "height": height},
            "prompt": prompt,
            "candidates": candidates,
            "review_status": "PENDING_HUMAN_REVIEW",
        }
    (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Review-only SAM2 output written to {args.output}. No candidate was approved.")


if __name__ == "__main__":
    main()
