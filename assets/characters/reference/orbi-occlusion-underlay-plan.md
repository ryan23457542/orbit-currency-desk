# Orbi occlusion-underlay reconstruction plan

## Decision

The current facial, arm, body and leg polygons are authoring guides only. They are not approved cut paths. The source is one flattened RGBA character image, so moving any extracted feature over the intact image would leave a duplicate feature beneath it. The previous generic inpainting experiment produced visible dark/gray artifacts and is rejected.

**Production readiness remains false.** Do not wire these cutouts into the live companion, and do not enable independent facial or limb motion.

## Occlusion zones to solve

| Zone | Foreground layer | Surface that must be reconstructed underneath | Current risk |
| --- | --- | --- | --- |
| Left eye | Left eye | Original eye socket / face surface | Duplicate eye or visible patch |
| Right eye | Right eye | Original eye socket / face surface | Duplicate eye or visible patch |
| Mouth | Mouth | Original muzzle / face surface | Double mouth or color discontinuity |
| Left arm | Left arm | Torso/side surface and any hidden contour | Hole, doubled arm edge |
| Right arm | Right arm | Torso/side surface and any hidden contour | Hole, doubled arm edge |
| Body | Body | Leg roots and any covered limb/background pixels | Seam at waist/hip |
| Left leg | Left leg | Body/hip pixels behind the leg | Gap or dark seam |
| Right leg | Right leg | Body/hip pixels behind the leg | Gap or dark seam |

The body and leg masks intentionally meet or overlap near the hip transition. They must not be forced into a non-overlapping partition without inspecting the original artwork.

## Required reconstruction workflow

1. Keep the supplied quadrant as the immutable reference. Record its dimensions, alpha channel and checksum before editing.
2. Refine each foreground boundary at native resolution. Preserve the original RGB values inside the approved mask; do not redraw or recolor the character.
3. For every moving feature, create a separate clean underlay showing the surface that would exist if that feature were absent. Reconstruct only pixels hidden by the original feature; do not alter visible neighboring artwork.
4. Use adjacent surface geometry, lighting, gradients and texture as references. Any hand-painted or synthesized region must be visually reviewed at 100% and at the final rendered size.
5. Composite each foreground layer over its underlay and compare it against the untouched source at rest. There must be no duplicate feature, halo, hard polygon edge, color seam, missing highlight or unexpected alpha fringe.
6. Test the full motion envelope, not just the neutral pose. Inspect gaps at the maximum translation/rotation for blink, talk, wave and celebrate.
7. Obtain visual approval of each layer/underlay pair before marking it production-ready. Keep unapproved layers out of the application bundle.

## Acceptance checks

- The neutral composite is visually indistinguishable from the original source at normal viewing size.
- At 100% zoom, mask edges follow the source silhouette without polygon corners or clipped highlights.
- Underlays contain no dark/gray inpainting holes, repeated facial details, duplicated limbs or invented visible anatomy.
- No transparent gaps appear through the character during the full motion envelope.
- Alpha edges remain clean on both light and dark backgrounds.
- The source art and the four existing static mascot cards remain unchanged.
- Reduced-motion and offline behavior remain supported.
- Production readiness is set to true only after all relevant pairs pass visual review; automated geometry tests alone are insufficient.

## Current status

- Facial masks: rough authoring only; prior inpainting underlay rejected.
- Arm masks: rough authoring only; underlays not reconstructed.
- Body/leg masks: rough authoring only; hip transition requires review; shoes remain part of whole-leg silhouettes.
- Milo, Nora and Tiko: source quadrants identified; no rig layers created.
- Live companion UI: unchanged.

This document is a gate and review procedure, not a claim that reconstruction is complete.
