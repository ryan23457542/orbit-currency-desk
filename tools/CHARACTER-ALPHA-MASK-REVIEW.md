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
- `*-mask.png`: exact binary support mask (`alpha > 0`).
- `*-mask-alpha-gt-16.png`: separate conservative comparison candidate (`alpha > 16`).
- `*-preview.png`: original artwork composited over a checkerboard.
- `*-preview-light.png` and `*-preview-dark.png`: original artwork composited over solid light and dark backgrounds to expose edge halos and contrast loss.
- `*-preview-alpha-gt-16.png`: threshold-candidate preview using the original soft alpha above 16.
- `manifest.json`: dimensions, exact and thresholded support-pixel counts, the number/fraction removed by the threshold, bounding boxes, and pending review status.

To choose another review directory, pass `--output PATH`. The tool refuses to
write inside `assets/characters`.

## Review rules

- Compare each mask with its original WebP at native dimensions.
- Confirm Orbi, Milo, and Tiko retain their original colored rim-light edges.
- Confirm Nora retains all four decorative stars as part of her complete silhouette.
- Compare both support thresholds carefully: the >16 candidate removes faint alpha pixels and may trim legitimate low-opacity edge glow. Keep the exact soft-alpha export as the reference.
- Compare checkerboard, light, and dark previews to identify halos, faint edge loss, or contrast-dependent defects. Inspect transparent gaps and antialiased edges; do not fill holes automatically.
- A successful extraction or passing test is not human approval and does not make
  these masks production-ready. The manifest deliberately remains
  `REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED`.

## Tests

```bash
python3 tests/test_character_alpha_extraction.py
```

## Human approval gate

Use [`CHARACTER-ALPHA-HUMAN-REVIEW-CHECKLIST.md`](CHARACTER-ALPHA-HUMAN-REVIEW-CHECKLIST.md) to review each character independently at native resolution. It records the rim-light and detached-detail invariants (including Nora's four stars), requires explicit evidence, and keeps visual acceptance separate from production approval.
