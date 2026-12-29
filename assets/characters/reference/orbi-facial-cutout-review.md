# Orbi facial cutout review — authoring v1

## Reviewed assets

- `eye-left.png` — isolated original eye pixels with transparent background.
- `eye-right.png` — isolated original eye pixels with transparent background.
- `mouth.png` — isolated original mouth pixels with transparent background.
- Matching `*-mask.png` files — source-space alpha masks.
- `feature-review.png` — side-by-side visual review.

## Current assessment

The extracted feature pixels retain the source artwork's colors and appearance and are suitable as **mask-authoring references**. The polygon edges are first-pass manual boundaries and still need edge refinement at native resolution.

## Blocking issue: face underlay

The source is a flattened RGBA image. Removing the eyes and mouth with generic inpainting leaves visible artifacts in the face shading and around the feature boundaries. The underlay test is rejected for production use.

Do not overlay these cutouts on the intact source for blink/talk animation; duplicate features would be visible. Do not ship a guessed turquoise patch as a replacement face surface.

## Next required work

1. Reconstruct a clean face underlay from the original artwork using controlled patch reconstruction and manual review.
2. Refine each mask against the original at 1:1 and mobile display sizes.
3. Produce closed-eye and mouth-state variants that preserve the original visual identity.
4. Composite every state against the same underlay and run visual regression.
5. Only then wire blink/talk states into the web/PWA companion.

## Scope guardrails

- The existing four square mascot overview cards remain unchanged.
- The other three characters are identified in the source but do not yet have production-ready isolated layers.
- No native Android build or release is part of this work.
