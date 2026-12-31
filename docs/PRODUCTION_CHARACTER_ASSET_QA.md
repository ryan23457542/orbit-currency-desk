# Production Character Asset QA

**Status:** Automated production-asset integrity checks are being introduced. Human silhouette approval and production SAM2 segmentation review remain separate, required gates.
**Scope:** The four registered full-body production WebP assets used by the browser character runtime: Orbi, Milo, Tiko, and Nora.

## 1. Non-negotiable preservation rules

- Treat the committed WebP files as source artwork. QA must be read-only unless a separate art-change proposal is approved.
- Preserve character identity, facial features, body proportions, silhouette, signature details, and intentional colored rim lighting.
- The colored edge lighting is intentional original artwork: Orbi and Tiko use cyan, Milo uses blue, and Nora uses green/cyan. Do not classify those colors as alpha fringe or remove them during cleanup.
- Do not replace occluded or missing artwork with AI-generated details and do not accept unreviewed segmentation as production-ready.
- Keep the four characters at a consistent perceived display scale. Compare alpha-visible bounds, not just the source canvas dimensions, because transparent padding can differ.

## 2. Automated checks

`tests/character-assets.browser.mjs` loads each asset through the registered profile's actual `assetPath` and inspects the decoded production WebP pixels in Chromium. It records:

- source dimensions and file identity/path;
- transparent, partial-alpha, and opaque pixel counts;
- alpha-visible bounds using alpha > 8;
- transparent padding on all four sides;
- visible width/height/area ratios and relative visible height against the four-character median;
- antialiased edge-pixel counts and mean edge RGB for diagnostics only;
- non-transparent pixels touching the source canvas edge.

The workflow writes `artifacts/character-assets/production-character-assets.png` and `production-character-metrics.json`. These are evidence for review, not a visual-approval certificate.

Do not introduce a numeric scale tolerance until the measured baseline has been reviewed against the original artwork and approved display composition. A difference in bounding-box ratios is a review signal, not permission to distort or crop a character.

## 3. Human silhouette and artwork-fidelity review

For each character, review the original source artwork and the production WebP side by side at:
- native resolution on a checkerboard background;
- the same normalized visible-height scale;
- actual in-app display size on narrow and wide viewports.

Record explicit approval or findings for:
- head/body proportions and recognizable silhouette;
- eyes, mouth, hands, feet, accessories, and signature details;
- contour continuity and edge quality at high zoom;
- transparent gaps, unwanted opaque pixels, clipping, and occlusion boundaries;
- intentional colored rim lighting;
- perceived scale parity across Orbi, Milo, Tiko, and Nora.

A pixel-statistics pass cannot determine whether a character still looks like the approved original. That requires human visual review.

## 4. SAM2 segmentation review — separate gate

The current mask-reviewer browser tests use synthetic fixtures to test the reviewer controls and diagnostics. They do **not** load production character art or real SAM2 outputs. No production character mask is approved by those tests.

A production segmentation review must:
1. use the exact committed character WebP (or a documented lossless source-pixel export) as the source image;
2. record the source asset path, Git blob SHA, dimensions, SAM2 model/checkpoint/version, inference settings, and any preprocessing/crop transform;
3. load the SAM2 binary mask at exactly the source image dimensions, with an explicit foreground convention;
4. inspect the overlay on checkerboard, light, and dark backgrounds at native resolution and high zoom;
5. inspect connected components, crop-edge contact, holes, thin structures, and detached fragments as diagnostics—not as substitutes for visual judgment;
6. manually correct contours and occlusion boundaries only against the approved source artwork;
7. retain before/after evidence and a reviewer decision for each character;
8. mark masks production-ready only after explicit human approval and a repeatable export/integrity check.

Do not claim SAM2 was run or that masks were reviewed until the actual model output and source-matched overlays are available.

## 5. Acceptance gate

- All four production assets load from their registered profiles.
- All four retain real transparent background pixels and visible artwork.
- No unexplained canvas-edge clipping is present.
- Visible-scale differences are measured and reviewed against approved art direction.
- Silhouette and signature details are approved by a human reviewer.
- SAM2 source/mask provenance, exact dimensions, overlays, and manual review are recorded independently.
- Character runtime and existing app behavior remain unchanged by QA-only work.

**Important:** Passing automated checks validates image decoding and measurable pixel properties. It does not prove silhouette fidelity, semantic identity, clean segmentation, or production mask approval.
