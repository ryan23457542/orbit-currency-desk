# CPU-only character alpha-mask review

The four original mascot WebP files already encode alpha. This tool exports that
existing alpha channel as review material without running SAM2, renting a GPU,
or changing production assets.

## Run

From the repository root:

```bash
python3 -m pip install Pillow
python3 tools/extract_character_alpha_masks.py
```

Review outputs are written to `artifacts/character-alpha-review/`:

- `*-alpha.png`: exact 8-bit source alpha, including antialiased/soft edges.
- `*-mask.png`: binary support mask (`alpha > 0`), with no hole filling or morphology.
- `*-preview.png`: original artwork composited over a checkerboard.
- `manifest.json`: dimensions, alpha pixel counts, bounding boxes, and pending review status.

To choose another review directory, pass `--output PATH`. The tool refuses to
write inside `assets/characters`.

## Review rules

- Compare each mask with its original WebP at native dimensions.
- Confirm Orbi, Milo, and Tiko retain their original colored rim-light edges.
- Confirm Nora retains all four decorative stars as part of her complete silhouette.
- Inspect transparent gaps and antialiased edges; do not fill holes automatically.
- A successful extraction or passing test is not human approval and does not make
  these masks production-ready. The manifest deliberately remains
  `REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED`.

## Tests

```bash
python3 tests/test_character_alpha_extraction.py
```
