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

## 10. Repository source inventory (main baseline)

The following Git tree inventory was checked against `main` before any rig-layer authoring. Blob SHAs identify exact source revisions; re-check them before each authoring pass.

| Character | Registered runtime source | Blob SHA | Source canvas |
|---|---|---|---:|
| Orbi | `assets/characters/Orbi/Orbi.webp` | `5869d374f91893bc64f156eef8d38a7b47458977` | 1239 × 1270 |
| Milo | `assets/characters/Milo/Milo.webp` | `c14a3ec50d05c270519f2449c8c340419908882d` | 1207 × 1303 |
| Tiko | `assets/characters/Tiko/Tiko.webp` | `ad2f06f3a39f1e0a389ddba093e93311ae444bd9` | 1228 × 1281 |
| Nora | `assets/characters/Nora/Nora.webp` | `cf6e990dae1610f9fb02c572163ba1f965e414ed` | 1212 × 1298 |

The registered character profiles point to these four transparent WebP files. These are the current full-body runtime artwork sources, not pre-separated rig layers.

Each character also has two multi-view reference sheets:

| Character | Primary four-side sheet (front/left/back/right) | Blob SHA | Supplemental top/bottom sheet | Blob SHA |
|---|---|---|---|---|
| Orbi | `assets/characters/Orbi/Orbi 4view_front_left side_back_right side.webp` | `d85a1473716c8a45a22b7863bb2cfe3be259dcd2` | `assets/characters/Orbi/Orbi 4view_top view_bottom view_front-back.webp` | `816e26bfe5e071388135fa8912d0dc0e2d39a02f` |
| Milo | `assets/characters/Milo/Milo 4view_front_left side_back_right side.webp` | `154135f6cb90e9552e49a9286a232039f7e1482f` | `assets/characters/Milo/Milo 4view_top view_bottom view_front-back.webp` | `06ad347984a618237cf94059353401775c2a0588` |
| Tiko | `assets/characters/Tiko/Tiko 4view_front_left side_back_right side.webp` | `264f9f856a2f249a97a82d91e7c825bf3ee104f5` | `assets/characters/Tiko/Tiko 4view_top view_bottom view_front-back.webp` | `b81968a8d0983d0c108b76c05e47e9884222adeb` |
| Nora | `assets/characters/Nora/Nora 4view_front_left side_back_right side.webp` | `b7d33c3162fce8ed9179857f12e31e752a4a0507` | `assets/characters/Nora/Nora 4view_top view_bottom view_front-back.webp` | `d5d52f67bbe87cb7f80a6439d835e06b895aced8` |

The multi-view sheets are reference material only. They do not prove that the front-facing runtime artwork has separable limbs, hidden overlap art, rig pivots, or animation-ready layers. Do not combine different view sheets into one character texture or use the supplemental sheet as a substitute for inspecting the primary sheet. The existing Orbi 3D pilot specifically designates its primary front/left/back/right sheet for its own shape-only experiment; that 3D workflow is separate from the 2D rig-source preparation described here.

### Inventory finding

The repository's current character rendering architecture document previously described the full-body runtime sources as SVG. The registered profiles and production asset tests identify them as transparent WebP. The architecture description is corrected in this PR to match the executable profile paths and current production files.

### Next safe action

Before choosing Orbi layer boundaries, inspect its primary four-side sheet and its registered full-body WebP at native resolution, then produce a labeled, non-destructive boundary proposal. Do not start with automatic limb extraction. Any uncertain hidden region remains explicitly unresolved until art direction and review.
