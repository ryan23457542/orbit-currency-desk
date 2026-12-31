# Reproducible SAM2.1 production-character segmentation review

**Status:** The four-character source-pixel prompt set has been structurally validated and visually accepted by the user. This is not SAM2 inference or mask approval; no inference is claimed until an operator runs the pipeline with the reviewed prompts and a pinned checkpoint.

## Why this is separate

The production WebP assets are immutable source artwork. Segmentation is a review aid, not an artwork replacement. Preserve original character identity, silhouette, proportions, details, transparency, and intentional rim lighting (Orbi/Tiko cyan, Milo blue, Nora green/cyan). Never use a generated mask to reconstruct missing or occluded pixels.

## Requirements

- Python 3.10+
- PyTorch 2.5.1+ and a compatible torchvision build, installed using the official PyTorch selector
- Meta SAM2 installed from the official repository at a recorded commit
- An official SAM2.1 checkpoint, stored outside the repository
- Pillow and NumPy

Official upstream: https://github.com/facebookresearch/sam2
Official checkpoint directory and config names are documented upstream. Default configuration here is `configs/sam2.1/sam2.1_hiera_l.yaml`; use the matching `sam2.1_hiera_large.pt` checkpoint.

## Prepare source-pixel prompts

Use the in-repository visual authoring tool at `tools/sam2-prompt-author.html`:

1. Serve the repository locally (for example, `python3 -m http.server 4173`) and open `http://127.0.0.1:4173/tools/sam2-prompt-author.html`.
2. Select each registered production character and load its production WebP.
3. Choose **Positive point** and click clearly visible pixels inside the intended character. Choose **Negative point** and click clearly outside the intended character. Place enough points to disambiguate nearby artwork, thin structures, or background.
4. Switch between characters; points remain in the page's in-memory working set. Add at least one positive point for every character.
5. Export `sam2-prompts.json`, then inspect its coordinates and labels before running inference.

The tool maps clicks to original source-pixel coordinates, not CSS/display pixels. It does not infer prompts or run SAM2. Its checkerboard is a display aid; the current SAM2 runner composites RGBA artwork over neutral gray and clips candidate masks to nonzero-alpha support. Fully transparent pixels cannot be selected, while partially transparent antialiased rim pixels remain eligible. Nora's four decorative stars are intentionally included in her special-character prompt set. The example file `tools/sam2-prompts.example.json` is intentionally empty. Do not run it as if it were a valid segmentation prompt. The tool's in-memory prompts are not persisted; export the JSON before closing or refreshing the page.

For manual authoring, each character needs positive points (label 1) inside the intended character and negative points (label 0) outside it, or a source-pixel box `[x1,y1,x2,y2]`. Coordinates refer to the original registered WebP dimensions; do not resize, crop, pad, or normalize the source.

## Run

From the repository root, with the official SAM2 repository installed and its config path available:

```bash
python tools/run_sam2_character_review.py \
  --prompts /absolute/path/to/sam2-prompts.json \
  --checkpoint /absolute/path/to/sam2.1_hiera_large.pt \
  --config configs/sam2.1/sam2.1_hiera_l.yaml \
  --output /absolute/path/to/sam2-review
```

The script reads the four registered production WebP paths directly and records SHA-256, dimensions, prompt provenance, checkpoint hash, all three SAM2 candidates, model scores, binary PNGs, and checker/light/dark overlays. It does not modify source artwork or select a winning mask. CPU is available for constrained testing but GPU is recommended.

## Human review gate

For every character and every candidate:
1. Confirm source hash and dimensions match the current production asset.
2. Inspect overlays at native size and high zoom on checkerboard, light, and dark backgrounds.
3. Check outer silhouette, hair/ears/accessories, hands/feet, thin structures, internal holes, detached fragments, crop-edge contact, and occlusion boundaries.
4. Compare colored edge lighting against the source; do not erase cyan/blue/green rim lighting as fringe.
5. Record a human decision and reasons. A model score is not a quality verdict.
6. Manually refine only with a documented source-matched editing process; preserve the raw SAM2 candidate.
7. Do not mark any mask production-ready until a reviewer approves it and the exported mask is rechecked for exact dimensions and provenance.

No masks, prompts, checkpoints, or inferred art are committed by this pipeline. Review output should be retained as a CI artifact or private QA evidence only after it has been inspected. The existing browser mask reviewer can load the exact source WebP and a same-dimension binary PNG for a second visual pass.

## Reproducibility record

Keep the SAM2 repository commit, Python/PyTorch/torchvision versions, checkpoint SHA-256, config, device, prompt file hash, source asset hashes, and reviewer decision with the output manifest. Never commit checkpoint weights or private prompt files.
