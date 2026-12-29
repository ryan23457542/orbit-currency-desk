# ORBIT reference-character animation assets

This folder defines the first-pass rig contract for the four exact characters in the supplied 2×2 reference artwork.

## Character mapping

- Orbi: top-left
- Milo: top-right
- Nora: bottom-left
- Tiko: bottom-right

## Rigging approach

The original artwork is a flattened RGBA render. It can be translated, gently floated, scaled and rotated as a whole immediately, but facial and limb animation requires separately masked layers plus repaired pixels behind each moving part. Do not fake independent motion by moving a crop over the intact flattened image: that creates doubled eyes, mouths or limbs.

The manifest records the intended semantic layers and initial normalized Orbi landmarks. These landmarks are a prototype for authoring masks, not production-ready cut paths. Each cutout must be visually reviewed at mobile scale and against the original before integration.

## Required states

- idle: subtle whole-body float; no part deformation
- blink: eyelid overlay or authored closed-eye replacement, then restore
- talk: mouth-shape swaps timed to dialogue activity (not phoneme claims)
- wave: articulated arm layer with repaired shoulder/body occlusion
- celebrate: small body/arm motion, with reduced-motion fallback

## Acceptance criteria

1. Preserve each character's exact colors, facial features, proportions, emblems and silhouette.
2. Keep the four existing square mascot overview cards unchanged.
3. Keep all assets local and cacheable for offline use.
4. Respect prefers-reduced-motion and pause nonessential animation when hidden.
5. Do not mark an animation state complete until the isolated layers have passed visual regression checks.
