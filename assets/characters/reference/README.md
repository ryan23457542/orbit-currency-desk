# ORBIT reference-character animation assets

This folder defines the first-pass rig contract for the four exact characters in the supplied 2×2 reference artwork.

## Character mapping

- Orbi: top-left
- Milo: top-right
- Nora: bottom-left
- Tiko: bottom-right

## Exact source crop geometry

The supplied RGBA source is 1212×1297 pixels. The four source regions are recorded in both normalized coordinates and exact pixel rectangles in `rig-manifest.json`: Orbi (0,0,606,648), Milo (606,0,606,648), Nora (0,648,606,649), and Tiko (606,648,606,649). Normalized vertical coordinates use the actual 1297-pixel source height, so the top and bottom rows are not incorrectly treated as equal halves. The lower row is 649 pixels tall because the source height is odd. These coordinates define the exact geometric crop boundary. The browser cropper re-encodes PNGs through canvas, so it does not guarantee byte-identical RGBA samples or preservation of hidden RGB values beneath fully transparent pixels. Separate source-pixel-preserving quadrant PNGs were prepared and shared as an external authoring ZIP; those PNG files are not committed in this repository yet. Neither the external crops nor the browser exports imply that production animation layers have been committed.

## SAM2-assisted mask review handoff

The local reviewer accepts a SAM2-exported **binary PNG mask** as a visual overlay, in addition to the exact character crop and the existing polygon JSON. Export one mask per semantic part (for example, Orbi left eye or left arm) at the exact crop dimensions: 606×648 for the upper row or 606×649 for the lower row. The foreground should be white (or another grayscale value ≥128) and the background black/transparent. Load the source crop first, then the SAM2 mask. Foreground pixels appear as a green overlay so a human can compare the segmentation against the original artwork.

This is an import/review bridge, **not an embedded SAM2 inference runtime**. SAM2 must run separately in a local research environment; do not send the artwork to a production service. The reviewer checks dimensions and displays the mask, but it does not convert the raster mask into production polygons, repair occlusion, or certify quality. Refine polygon boundaries separately, inspect edges at native resolution, and keep productionReady false until hidden underlays and composites pass visual approval. Never use a SAM2 mask to replace or redraw the original character.

## Rigging approach

The original artwork is a flattened RGBA render. It can be translated, gently floated, scaled and rotated as a whole immediately, but facial and limb animation requires separately masked layers plus repaired pixels behind each moving part. Do not fake independent motion by moving a crop over the intact flattened image: that creates doubled eyes, mouths or limbs.

The manifest records the intended semantic layers and initial normalized Orbi landmarks. These landmarks are a prototype for authoring masks, not production-ready cut paths. Each cutout must be visually reviewed at mobile scale and against the original before integration.

## Facial underlay experiment

Two non-production approaches were tested against the exact Orbi source: conventional inpainting after removing the eye/mouth regions, and simple skin-coloured eyelid/mouth cover overlays. Both were rejected in visual review. Inpainting left visible eye-colour remnants and distorted face shading; the overlays produced obvious flat patches/halos and did not blend with the original 3D lighting.

Do not commit or ship either result as an animation asset. The face needs manually authored, lighting-matched underlay reconstruction (or a properly layered source illustration) before eye or mouth features can move independently. Until that exists, preserve the original face intact and limit Orbi to whole-character motion. This is an explicit quality gate, not a reason to redraw or replace the supplied character.

## Required states

- idle: subtle whole-body float; no part deformation
- blink: eyelid overlay or authored closed-eye replacement, then restore; only after the cover/underlay passes visual review
- talk: mouth-shape swaps timed to dialogue activity (not phoneme claims); only after mouth underlay and edge quality pass
- wave: articulated arm layer with repaired shoulder/body occlusion
- celebrate: small body/arm motion, with reduced-motion fallback

## Acceptance criteria

1. Preserve each character's exact colors, facial features, proportions, emblems and silhouette.
2. Keep the four existing square mascot overview cards unchanged.
3. Keep all assets local and cacheable for offline use.
4. Respect prefers-reduced-motion and pause nonessential animation when hidden.
5. Do not mark an animation state complete until the isolated layers have passed visual regression checks.
