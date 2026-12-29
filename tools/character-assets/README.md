# ORBIT free character cutout workflow

This is a free-first alternative to the paid fal processing path.

## Start here

Open the [Google Colab notebook](https://colab.research.google.com/github/ryan23457542/orbit-currency-desk/blob/tools/free-character-cutout-workflow/tools/character-assets/ORBIT_Free_Character_Background_Removal.ipynb).

1. Run the cells in order.
2. Upload only the original `assets/characters/Orbi/Orbi.webp` runtime image.
3. Review the transparent PNG at full size.
4. If edges/details are wrong, repair the mask in GIMP before approval.
5. The current Orbi draft has been visually approved by the user. Re-run the approval and export cells to create and verify the lossless WebP in the Colab session.

## Tools

- **rembg** (MIT-licensed project): local/open-source background-removal baseline; the notebook uses its CPU ONNX runtime.
- **GIMP**: manual mask/edge repair and inspection.
- **SAM 2**: optional separate segmentation aid for difficult regions. It is not wired into this notebook; its installation/checkpoint and runtime requirements need a separate validation pass.
- **Google Colab**: free tier may be available, but runtime/GPU availability, limits and session duration are controlled by Google and are not guaranteed.

## Non-negotiable asset safeguards

- Never overwrite the originals.
- Never accept AI-regenerated or redrawn character art as a cutout.
- Preserve facial features, proportions, color, dark outlines, fingers, hair and clothing details.
- Inspect on light, dark and checkerboard backgrounds.
- Verify actual alpha transparency and reopen the exported WebP.
- Pilot Orbi first. Do not batch-process Milo, Nora or Tiko until Orbi passes review.
- Passing notebook cells is not proof of visual quality. A human review is required before any production PR.

The notebook records the user's approval of the current Orbi pilot draft. The export cell verifies dimensions and real alpha transparency; it leaves the output in the Colab session and does not force a download.
