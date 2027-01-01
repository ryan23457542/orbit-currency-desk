# Orbi Rig Boundary Proposal — Non-destructive Review

**Status:** Proposed boundaries only. Not a layer export, art approval, or rigging approval.
**Source baseline:** `main` at the time of review; re-verify the blob SHAs below before authoring.
**Scope:** Orbi only. No production artwork or runtime code is changed.

## 1. Exact source pair

| Purpose | Repository path | Blob SHA | Canvas |
|---|---|---|---:|
| Registered full-body artwork | `assets/characters/Orbi/Orbi.webp` | `5869d374f91893bc64f156eef8d38a7b47458977` | 1239 × 1270 |
| Primary four-view reference | `assets/characters/Orbi/Orbi 4view_front_left side_back_right side.webp` | `d85a1473716c8a45a22b7863bb2cfe3be259dcd2` | 1664 × 832 |

The runtime artwork is the pixel authority for the front-facing source. The four-view sheet has been visually inspected and is a shape and occlusion reference only; it must not be composited into the runtime source or treated as hidden-pixel evidence. It helps confirm side silhouette and attachment context, but cannot supply exact hidden front-source pixels.

## 2. Coordinate and registration rules

- Keep every proposed layer on the exact 1239 × 1270 source canvas, with origin (0,0) at the top-left.
- Do not crop individual layers for authoring or export unless the original canvas transform is retained and recorded.
- Store normalized coordinates only as review annotations; convert to integer source pixels after inspecting the original at native resolution.
- This document intentionally does not invent pixel boundary coordinates from a scaled preview. Pixel-accurate paths require native-resolution inspection and an overlay saved against the exact source revision.
- All source pixels, including semi-transparent edge pixels and the cyan rim-light treatment, remain attributable to the original artwork unless a reviewer explicitly documents otherwise.

## 3. Proposed semantic regions

These are candidate groups for a first rig-source investigation, not final cut lines.

| ID | Candidate group | Visible evidence in source | Boundary risk | Initial disposition |
|---|---|---|---|---|
| ORB-H | Head mass and crest | Large head silhouette, top crest, side gills | Head/body seam and side gill attachment; crest parts overlap the head | Keep crest and gills attached to head for first POC unless a reviewed motion requires otherwise |
| ORB-F | Face details | Brows, eyes, cheeks, mouth | Features are painted/shaded into a 3D-like head surface; independent movement can expose missing pixels | Keep as a registered detail group; blink/mouth motion requires separate art review |
| ORB-T | Torso/body | Main body, belly panel and heart mark | Both arms overlap the torso; head overlaps upper body; legs meet lower body | Treat torso + belly panel + heart as one base group initially |
| ORB-AL | Image-left arm/hand | Bent arm and fist on image-left | Shoulder is occluded by head/body; wrist/hand transition is sculpted | Candidate arm/hand group; do not split hand until boundary is clear at native resolution |
| ORB-AR | Image-right arm/hand | Extended arm and open hand on image-right | Shoulder attachment and wrist transition; hand silhouette has separated fingers | Candidate arm/hand group; preserve finger silhouette and edge lighting |
| ORB-LL | Image-left leg | Leg visible below torso | Hip seam partly hidden by torso; shoe overlaps ankle | Candidate leg group; hidden hip pixels unresolved |
| ORB-LR | Image-right leg | Leg visible below torso | Hip seam partly hidden by torso; shoe overlaps ankle | Candidate leg group; hidden hip pixels unresolved |
| ORB-SL | Image-left shoe | Shoe and sole | Ankle/shoe transition and laces | Keep shoe attached to leg for first POC unless a foot motion is required |
| ORB-SR | Image-right shoe | Shoe and sole | Ankle/shoe transition and laces | Keep shoe attached to leg for first POC unless a foot motion is required |

Image-left/right refer to the viewer-facing source image, not Orbi's anatomical left/right. Resolve anatomical naming only after checking the side views.

## 4. Attachment and occlusion map

The following are known review hotspots from the front source. Exact contours and hidden extents remain unresolved until a native-resolution overlay is produced.

| Junction | Visible overlap to inspect | Hidden region policy |
|---|---|---|
| Head ↔ torso | Lower head contour over upper torso/neck | Do not fabricate neck or rear-head pixels; record any required reconstruction |
| Arm-left ↔ torso | Shoulder and upper-arm root | Keep shoulder attachment intact; no independent arm translation until overlap is reviewed |
| Arm-right ↔ torso | Shoulder and upper-arm root | Keep shoulder attachment intact; open hand remains intact |
| Hand ↔ forearm | Wrist transition on both arms | Do not cut through shaded volume or erase semi-transparent rim pixels |
| Torso ↔ legs | Lower belly/body contour over hip roots | Hidden hip and upper-leg pixels require explicit reconstruction proposal if movement exposes them |
| Leg ↔ shoe | Ankle opening and shoe collar | Preserve shoe laces, collar, sole, and silhouette as a single visual unit initially |
| Face ↔ head | Eyes, brows, cheeks, mouth | Keep face details registered to head; any independent eye/mouth animation requires replacement artwork and review |

## 5. First proof-of-concept motion limits

Use only motions that do not require unsupported hidden artwork:

1. A very small head rotation/tilt around a reviewed neck pivot, with the torso held still.
2. A blink using separately authored eyelid artwork only after the eye region is reviewed.
3. A subtle arm gesture only if the shoulder overlap can remain visually intact without revealing missing pixels.

Do not attempt a full walk cycle, large arm swing, full head turn, or body twist in the first POC. Those motions are likely to expose hidden surfaces not present in the front-facing source.

## 6. Review overlay specification

The next authoring artifact should be a separate, non-destructive overlay image or vector annotation with:

- the exact original 1239 × 1270 source as the locked background;
- one clearly named color per proposed group;
- boundary lines that do not obscure the source details;
- dashed or hatched marks for uncertain boundaries;
- explicit `UNRESOLVED / RECONSTRUCTION NEEDED` labels at occluded junctions;
- source revision SHA printed in the review metadata, not baked into the character artwork;
- a legend distinguishing visible-source boundary, proposed cut, and unresolved hidden extent.

The technical reviewer must be able to toggle the overlay off and compare the untouched source underneath. Do not flatten annotations into the source image.

### 6.1 Current hotspot locator

`docs/reviews/orbi-rig-hotspot-overlay.svg` is a first-pass locator on the original 1239 × 1270 canvas. `docs/reviews/orbi-rig-hotspot-review.json` is the machine-readable companion manifest; keep its source SHA, dimensions, marker coordinates, and pending-review flags synchronized with the SVG. Its numbered circles are approximate inspection targets only; they are not cut lines, pivots, segmentation masks, or measured anatomical boundaries.

| Marker | Approximate review target |
|---:|---|
| 1 | Lower head / upper torso transition |
| 2 | Image-left shoulder / arm-root transition |
| 3 | Image-right arm root / torso overlap |
| 4 | Image-left fist / forearm transition |
| 5 | Image-right wrist / open-hand-to-forearm transition |
| 6 | Image-left lower torso / hip overlap |
| 7 | Image-right lower torso / hip overlap |
| 8 | Image-left ankle / shoe-collar transition |
| 9 | Image-right ankle / shoe-collar transition |

A separate static-integrity pass on 2027-01-01 parsed the JSON manifest and checked the source blob SHA, canvas/viewBox dimensions, relative source reference, nine marker coordinate pairs, paired circle count, marker-number labels, and pending-review flags. All structural checks passed. This is metadata/vector consistency evidence only and does not approve any boundary. The Chromium render regression subsequently ran successfully in [quality workflow run #740](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53093301917) on commit `accc24e23fb0752ff98984b3a5a169649427cc07`; its native-canvas PNG artifact was retrieved and visually inspected at 1239 × 1270. The rendered composite shows all nine numbered approximate hotspots over the exact source artwork, with the cyan rim lighting retained. This records a visual review of the overlay composite only—not a native-resolution anatomical boundary review or approval.

The first native-resolution comparison identified several misplaced pointers. Markers 2, 4, 8, and 9 have been repositioned as approximate inspection targets against the exact source canvas. Marker number labels are aligned to their corresponding circle centers for consistent reading. The source blob SHA and both source dimensions have been re-verified. The four-view sheet has been visually inspected. The SVG composite has now been raster-rendered by Chromium at the exact 1239 × 1270 canvas size; the resulting artifact was retrieved and visually inspected. All nine numbered circles are visible, and the original cyan rim lighting remains present. This closes only the rendered-composite inspection gate. No user technical review or boundary confirmation has been performed. The user is not expected to approve specialist artifacts. The exact visible contour, overlap ownership, and any hidden extent still require native-resolution technical review. Do not derive a cut path, pivot, or pixel mask from the circle centers or radii. If a marker does not land on the intended junction when opened against the exact source, correct the annotation before any boundary authoring.

## 6.2 Marker-by-marker technical review worksheet

This worksheet turns the nine approximate locator circles into explicit review questions. It does not convert any marker into a boundary or grant approval. Review each junction on the exact front source at native resolution; use the four-view sheet only to understand shape and attachment context. If the visible front contour does not reveal the full attachment, record the hidden extent as unresolved rather than inferring pixels from another view.

| Marker | Review question at the front-source junction | Four-view cross-check | Block condition |
|---:|---|---|---|
| 1 — lower head / upper torso | Can the lower head silhouette be separated from the upper torso without cutting through the neck shading, overlap, or cyan edge pixels? | Check side silhouette for head depth and neck/body continuity. | Neck or rear-head pixels would need to be invented, or the seam cannot be followed unambiguously. |
| 2 — image-left shoulder / arm root | Where does the bent arm's visible shoulder volume end and torso volume begin? Is the apparent seam a real contour or only a shading transition? | Check the side views for shoulder depth and arm attachment; do not transfer their contour as front pixels. | Shoulder root is occluded or only implied by shading; independent arm motion would expose missing pixels. |
| 3 — image-right shoulder / arm root | Where does the extended arm emerge from the torso, and which edge belongs to the arm versus the torso? | Check side views for arm projection and torso depth. | The arm/torso overlap cannot be separated without guessing hidden shoulder artwork. |
| 4 — image-left fist / forearm | Is there a defensible wrist/hand transition that preserves the sculpted fist, finger forms, highlights, and rim light? | Check hand thickness and arm direction in the side views. | The proposed seam crosses continuous shading or requires unseen wrist/hand pixels. |
| 5 — image-right wrist / open hand | Can the wrist transition be traced while keeping all separated fingers and the open-hand silhouette intact? | Check side views for palm depth and finger projection. | A cut would split fingers, erase edge lighting, or expose an unsupported wrist surface. |
| 6 — image-left lower torso / hip | Where does the torso silhouette stop and the image-left upper leg begin? Which pixels are hidden behind the belly/body? | Check front/back and side views for hip placement and leg attachment. | The hip seam is hidden or leg translation would reveal missing upper-leg/hip pixels. |
| 7 — image-right lower torso / hip | Is the opposite hip junction independently visible, or does it share the same torso overlap ambiguity? | Check the corresponding side/back views without assuming symmetry. | The visible contour does not prove the hidden hip extent or the two sides differ in an unresolved way. |
| 8 — image-left ankle / shoe collar | Can the ankle-to-shoe transition be separated without damaging the shoe collar, laces, sole, or continuous leg shading? | Check side view for shoe depth and ankle insertion. | The collar boundary is ambiguous or a split would require reconstructing hidden ankle pixels. |
| 9 — image-right ankle / shoe collar | Does the right ankle/shoe transition have a distinct contour, and are its visible details preserved independently? | Check the opposite-side view; do not assume it mirrors marker 8. | The shoe/leg seam is unclear or independent foot movement would expose unsupported pixels. |

### Required record for each marker

The assistant's technical review record must include: (1) exact source SHA and native canvas, (2) whether the intended junction is visibly traceable, (3) the confirmed visible contour only, (4) any hidden/occluded extent as unresolved, (5) whether the four-view reference supports attachment context without supplying front pixels, and (6) a decision of `PENDING`, `BLOCKED — NEEDS ART REVIEW`, or `READY FOR BOUNDARY DRAFT`. The last status permits only a separate boundary draft for further review; it is not rig-source approval.

The assistant must not mark a hotspot accepted merely because its circle is near the expected region. Do not use symmetry to infer the opposite side. Do not infer anatomical contours from the circle center/radius, from the side/back image, or from the appearance of a shaded transition alone.


### 6.3 Locator status and technical ownership — 2027-01-01

The user's earlier comments were informal visual impressions only. The user has explicitly stated that they do not understand specialist rig-boundary review and cannot provide reliable technical approval. Those comments are not evidence that a natural boundary exists at any marker; they are not anatomical review, boundary confirmation, contour validation, or approval. The user is not responsible for technical QA.

The nine markers remain provisional assistant-authored inspection coordinates. A wider native-resolution contextual crop now places marker 3 in the intended visible shoulder/arm-root junction neighborhood, but does not approve a contour. Markers 5 and 6 remain on forearm/upper-leg surface regions; markers 8 and 9 remain above the visible shoe-collar transitions; marker 7 is near the lower torso/leg overlap but its exact seam ownership is unresolved. Do not infer or draw contours from these positions. Recalibrate only where the front-source pixels establish a defensible junction, and leave any occluded or ambiguous extent unresolved.

The assistant owns all specialist inspection, technical validation, regression testing, and evidence-based decisions. Do not request technical sign-off from the user. Preserve the original artwork, proportions, cyan rim lighting, and semi-transparent edges. The four-view sheet may provide shape and occlusion context only; it cannot supply hidden front pixels.

**Native-source inspection aid:** `docs/reviews/orbi-rig-hotspot-detail-sheet.svg` contains enlarged crops from the exact original WebP. Its amber marks are provisional locator centers only. The browser regression verifies crop structure and source references; a rendered crop is not proof of anatomical correctness.

**Next technical gate:** recalibrate the provisional locators from the native source and document confidence/occlusion per junction. Only trace visible contours that can be followed unambiguously in the front source. Do not create layer artwork, masks, reconstruction, or rigging assets until the boundary evidence and full-canvas composite validation are complete.

## 7. Acceptance checklist

- [x] Exact source blob SHA and dimensions re-verified.
- [ ] Native-resolution front artwork inspected at every proposed boundary.
- [x] Four-view sheet checked for side/back anatomy without treating it as front hidden-pixel evidence.
- [ ] Head, face details, torso, arms, hands, legs, and shoes have explicit group decisions.
- [ ] Every occluded junction is either proven safe for the intended motion or marked unresolved.
- [ ] Cyan rim light and all source-visible details are preserved.
- [ ] Composite of proposed layers reproduces the original source with no unexplained gaps, overlaps, shifts, or color changes.
- [ ] Reconstructed pixels, if any, are separately marked and not approved implicitly.
- [ ] Assistant technical review records either `READY FOR BOUNDARY DRAFT` or `BLOCKED — NEEDS ART REVIEW`; no user sign-off is required.

Until these checks pass, this remains a boundary proposal only and must not be imported into a rigging tool as an approved source package.

## 8. Current decision

**Proceed with native-resolution annotation only. Do not split, repaint, reconstruct, or rig yet.** The safest first POC is intentionally small: preserve the head/torso/arm/leg visual units, then introduce independently moving facial or limb layers only when their boundaries and hidden regions are supported by reviewed artwork.

A dedicated Playwright regression test is present at `tests/orbi-rig-hotspot-overlay.browser.mjs` and wired into `.github/workflows/quality.yml`. It verifies the source WebP SHA against the manifest, SVG dimensions and relative source reference, all nine hotspot coordinate pairs, outer radii, center radii, and labels, and that rendered-composite review is tracked independently while boundary-path and rig-source approval flags remain false. It then opens the SVG in Chromium, verifies that the actual embedded SVG image element resolves to the exact source asset and spans the native canvas, fetches and decodes that exact asset URL at native dimensions, and captures `artifacts/orbi-rig-hotspot-review/orbi-hotspot-overlay.png` for review. The browser test captures the SVG element itself in Chromium as a transparent-background PNG using its element bounds, avoiding browser document margins, verifies the screenshot dimensions, and compares exact RGBA values against the source WebP for every native-canvas pixel outside explicitly excluded annotation regions (at least 1,000,000 unannotated pixels required). Every pixel is accounted for as compared or intentionally excluded; this is full-canvas source-pixel validation outside the authored title and marker annotations. The base-workflow blocker was resolved by the separately merged workflow bootstrap in [PR #169](https://github.com/ryan23457542/orbit-currency-desk/pull/169). The Orbi browser test then executed successfully in [quality workflow run #740](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53093301917), including native-resolution artifact generation and sampled RGBA comparison. The regression was re-executed successfully on the latest review-branch head in [quality workflow run #743](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53093791644); all workflow job steps passed. The generated PNG was retrieved and visually inspected at its native 1239 × 1270 dimensions. This evidence validates the overlay rendering and sampled source-pixel preservation only; it is not exhaustive pixel-difference proof, anatomical boundary approval, or rig-source approval. Technical review of every proposed boundary and layer-authoring/rig-source approval remain separate gates. The user is not expected to perform specialist review.


## 9. External technical references

The boundary-first workflow is consistent with established 2D puppet authoring guidance. Adobe Character Animator documents independent body-part layers/groups, their attachment origins, and parent-mesh overlap; it also warns that excessive mesh expansion can cause separately moving regions such as legs to warp together. See [Adobe — Working with layers](https://helpx.adobe.com/adobe-character-animator/desktop/rigging/puppet-layers.html) and [Adobe — Mesh, attachments, and handles](https://helpx.adobe.com/adobe-character-animator/desktop/rigging/attachment-and-handles.html). Spine's official guide describes visual attachments as grouped under slots attached to bones, reinforcing that a rig source requires deliberate layer/attachment structure rather than a segmentation mask alone: [Spine — Attachments](https://en.esotericsoftware.com/spine-attachments). These references support the conservative workflow; they do not establish Orbi's pixel boundaries or justify reconstructing hidden artwork.


### 6.4 Follow-up inspection — quality workflow #758 — 2027-01-01

The latest PR head `dc1cdfda7a4f6297dd85895ee20a82ef25e39efb` passed quality workflow [#758](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53098211577). The workflow completed all 26 job steps, including the native-resolution Orbi overlay/detail-sheet browser test, exhaustive RGBA comparison outside annotation exclusions, SAM2 regressions, responsive checks, and production character-asset integrity checks. The #758 screenshot artifact was retrieved and inspected. This run validates the current review branch head and browser artifacts; it does not approve anatomy or rigging.

The #758 detail sheet still uses 120 × 110 source-pixel crops. Reinspection of the crop centers shows that marker 3 is on a smooth arm-surface region rather than demonstrably on the arm-root/torso junction. Marker 5 remains on the forearm surface; marker 6 on the upper-leg surface; marker 8 on the outer lower-leg silhouette rather than the shoe collar; and marker 9 on the lower-leg surface above the shoe. Marker 7 remains close to the lower torso/leg overlap but its center does not establish the seam. Markers 1, 2, and 4 remain candidate inspection neighborhoods only; none is accepted as a boundary. These crop observations are not sufficient to derive replacement coordinates. All nine markers remain pending, and no coordinates were changed.

The next diagnostic should increase contextual crop coverage before any recalibration: retain the exact source-pixel coordinate transform, show the intended junction in a wider crop, and keep marker centers visually distinct from any proposed contour. Do not treat the four-view sheet as evidence for hidden front pixels. Preserve the original WebP, including cyan rim lighting and semi-transparent edges.


### 6.5 Wider-crop findings — quality workflow #760 — 2027-01-01

The diagnostic sheet now shows 180 × 165 source-pixel crops (displayed at 2×) rather than 120 × 110 crops. The browser test asserts each crop's exact source-coordinate window and original source reference. Quality workflow [#760](https://github.com/ryan23457542/orbit-currency-desk/actions/runs/53098615130) passed all 26 job steps on commit `a315a84e8028f9cee18c7fc172b387fdc6408ee0`; the screenshot artifact was retrieved and visually inspected.

The wider context clarifies that markers 3, 5, 6, 7, 8, and 9 are not centered on their intended junctions: 3 and 5 sit on the extended arm/forearm surfaces, 6 and 7 sit on upper-leg surfaces below the torso/hip overlap, 8 is on the outer lower-leg silhouette, and 9 is on the lower-leg surface above the shoe collar. Markers 1, 2, and 4 remain plausible junction neighborhoods only. No marker is approved as a boundary, and no coordinates have been changed. This is a crop-center placement assessment, not contour tracing or mask approval.
