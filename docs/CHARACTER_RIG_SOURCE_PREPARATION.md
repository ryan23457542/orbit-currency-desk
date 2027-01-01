# ORBIT Character Rig Source Preparation — Review Gate

**Status:** Preparation specification only. No character artwork, masks, or runtime assets are approved or modified by this document.

## 1. Purpose

Define the safe path from the four approved full-body character illustrations to a reviewed 2D-rig source package. The whole-character alpha exports from the CPU-only review workflow are useful for silhouette and transparency QA, but they are not rigging layers.

A whole-character mask answers: "Which pixels belong to this character's overall cutout?" A rig source package must additionally answer: "Which independently moving part owns each pixel, and what artwork must exist behind the neighboring parts when they move?"

Do not treat these as interchangeable.

## 2. Current evidence and limits

The source WebP artwork for Orbi, Milo, Tiko, and Nora already contains alpha. The alpha review workflow preserves that source alpha and produces whole-character support masks without segmentation inference or destructive cleanup.

The following are not established by a whole-character mask:

- head, torso, upper/lower arm, hand, upper/lower leg, or foot ownership;
- eye, eyelid, eyebrow, mouth, or other facial-feature layers;
- hidden artwork behind overlapping parts;
- bone pivots, mesh weights, deformation-safe topology, or animation-ready geometry;
- whether a contour remains visually correct through a range of poses.

Therefore, do not import the current whole-character mask as a completed rig layer, do not automatically split it using geometry, and do not infer hidden pixels.

## 3. Required source-layer package

For each character, prepare a separate, versioned working package derived from the exact approved source artwork. Only create a layer where the source supports a defensible boundary.

Potential layer groups (not a mandatory cut list):

- body: torso, head, neck, upper/lower arms, hands, upper/lower legs, feet;
- face: eyes, eyelids, brows, mouth, and other authored details;
- accessories and signature details;
- intentional decorative elements that must move with or remain attached to a defined character region.

The final layer inventory is character-specific. Do not force identical anatomy, accessories, or layer counts across the four characters.

Each layer must retain:
- source character ID and source asset path;
- source Git blob SHA and source pixel dimensions;
- layer name and semantic purpose;
- exact source-coordinate canvas dimensions and origin;
- alpha channel and color profile where present;
- parent/attachment relationship, if any;
- pivot proposal and rationale;
- occlusion/reconstruction status;
- reviewer and review decision.

Keep the original source artwork immutable. Store working layers and previews outside production asset directories until separately accepted.

## 4. Occlusion and reconstruction policy

Rigging exposes areas that are hidden in the neutral source pose. Those areas must not be guessed or silently synthesized.

For every proposed layer boundary:
1. Record which neighboring part occludes it in the source pose.
2. Identify the minimum hidden area that must be reconstructed for the intended motion.
3. Prepare a clearly marked reconstruction proposal in a working copy only.
4. Keep source-visible pixels distinguishable from reconstructed pixels in the review evidence.
5. Obtain visual review before the reconstruction is treated as approved art.

If the intended movement requires unsupported anatomy or uncertain design decisions, stop and request an art-direction decision. Do not use generative fill, SAM2, morphology, or automatic inpainting as an approval substitute.

## 5. Preservation invariants

- Preserve each character's identity, proportions, face, silhouette, signature details, and original colors.
- Preserve intentional rim lighting: Orbi and Tiko cyan; Milo blue; Nora green/cyan.
- Nora's four decorative stars are intentional character details. Retain all four, document their attachment/placement, and do not classify them as noise or background.
- Preserve source canvas coordinates and alignment across layers; do not independently crop layers in a way that loses registration.
- Do not normalize character proportions or force identical layer structures.
- Compare perceived scale using visible bounds and the existing production asset QA process; do not distort artwork to satisfy a numeric target.

## 6. Review evidence

For each character, provide:
- original source at native resolution;
- layer inventory and labeled layer-sheet preview;
- each layer on checkerboard, light, and dark backgrounds;
- composite reconstruction over the original source for pixel-alignment review;
- high-zoom boundary and overlap views;
- explicit marking of source-visible versus reconstructed pixels;
- proposed pivots and intended motion range;
- a review record for every uncertain boundary or reconstructed region.

Review both isolated layers and the assembled neutral-pose composite. A visually plausible composite does not prove each layer is correctly separated.

## 7. Acceptance gates

A character's rig-source package may proceed to a rigging proof of concept only when:

- the exact source asset and revision are recorded;
- all source-visible pixels are accounted for or explicitly documented as intentionally excluded;
- no unexplained gaps, overlaps, halos, or alignment shifts appear in the assembled composite;
- all signature details and rim lights are retained;
- Nora's four stars are individually accounted for;
- reconstructed regions are clearly labeled and separately approved;
- pivots and intended motion ranges have been reviewed;
- the reviewer records **ACCEPTED FOR RIGGING POC** or **BLOCKED — NEEDS ART REVIEW**.

Acceptance is per character and per source revision. Approval of one character does not approve the others.

## 8. Staged implementation

1. Inventory the exact source assets and existing alpha review outputs.
2. Select one character as a non-production authoring pilot only after the source-layer plan is reviewed.
3. Create a layered working source and evidence package outside production paths.
4. Review the neutral-pose composite and all reconstructed regions.
5. Test a small motion set in an isolated proof of concept.
6. Compare identity fidelity, edge behavior, deformation, export size, offline loading, and low-end Android performance.
7. Repeat the process for other characters only after the pilot workflow is demonstrably reliable.

Do not begin a four-character bulk rigging pass from unreviewed layers.

## 9. Explicit non-goals

This specification does not approve:
- any current whole-character alpha mask for production;
- any SAM2 candidate as a rigging layer;
- any reconstructed hidden artwork;
- any character rig, bone layout, mesh weights, animation, or runtime renderer;
- any modification to production WebP/SVG assets or calculator behavior.

The existing static character presentation remains the fallback until a separately reviewed proof of concept passes its acceptance gates.
