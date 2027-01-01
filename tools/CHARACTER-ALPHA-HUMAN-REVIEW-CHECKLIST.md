# ORBIT mascot alpha-mask human review checklist

This checklist is the approval gate for the CPU-only exports in
`artifacts/character-alpha-review/`. A passing extraction test or a plausible
thumbnail is not approval. Review each character independently at native
resolution and retain the source WebP as the visual authority.

## Required evidence

For each of Orbi, Milo, Tiko, and Nora, inspect all of the following:

- Original WebP on checkerboard, light, and dark backgrounds.
- Exact soft alpha (`*-alpha.png`) and exact support mask (`*-mask.png`, alpha > 0).
- Threshold candidate (`*-mask-alpha-gt-16.png`) only as a comparison; never
  silently substitute it for exact support.
- A high-zoom inspection of the full outer contour, including the faintest
  legitimate antialiasing and rim-light pixels.
- A full-frame inspection for detached intentional details, transparent holes,
  narrow bridges, and accidental isolated fragments.

## Character-specific invariants

- **Orbi:** preserve the complete silhouette and original cyan rim-light edge.
- **Milo:** preserve the complete silhouette and original blue rim-light edge.
- **Tiko:** preserve the complete silhouette and original cyan rim-light edge.
- **Nora:** preserve the complete silhouette, green/cyan rim-light edge, and all
  four decorative stars. Each star must remain a distinct, fully retained
  intentional part of Nora's mascot cutout.

Do not classify a detached detail as noise solely because it is disconnected
from the main body. Nora's stars are an explicit example of intentional
disconnected components.

## Decision rules

A character may be marked visually accepted only when every applicable
invariant above is confirmed against the original artwork. If any edge, star,
detail, or transparent gap is uncertain, record **BLOCKED — NEEDS REVIEW**;
do not guess or repair it automatically.

The alpha > 16 candidate removes faint source-supported pixels. It must not be
chosen merely because it looks cleaner or has fewer components. Prefer exact
soft alpha unless a human reviewer identifies a specific source defect and
documents the reason for an alternate treatment.

No morphology, hole filling, blur, erosion, dilation, RGB segmentation, or
inpainting is permitted in this approval stage. Geometry and component
statistics are diagnostic hints, not semantic proof.

## Per-character sign-off record

Copy this record for each character and complete it only after visual review:

```text
Character:
Source artwork / revision:
Reviewer:
Review date:
Native-resolution original checked: YES / NO
Exact soft alpha checked: YES / NO
Exact support mask checked: YES / NO
Light / dark / checkerboard backgrounds checked: YES / NO
Outer contour and faint rim-light checked: YES / NO
Intentional detached details checked: YES / NO / NOT APPLICABLE
Transparent gaps and holes checked: YES / NO
Threshold candidate comparison documented: YES / NO
Decision: ACCEPTED FOR NEXT REVIEW / BLOCKED — NEEDS REVIEW
Evidence / notes:
```

## Scope boundary

This sign-off applies only to the reviewed mask representation. It does not
approve source artwork changes, occlusion reconstruction, animation, motion
safety, character layering, or production integration. Production assets and
runtime behavior remain unchanged until their own separate acceptance gates
pass. Keep the manifest status
`REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED` until the required human review is
recorded and a separately scoped production decision is made.
