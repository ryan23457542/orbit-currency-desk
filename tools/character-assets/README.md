# ORBIT free character cutout workflow

This is a free-first, one-click visual review workflow for the Orbi character.

## Start here

Open the [Google Colab notebook](https://colab.research.google.com/github/ryan23457542/orbit-currency-desk/blob/tools/free-character-cutout-workflow/tools/character-assets/ORBIT_Free_Character_Background_Removal.ipynb).

1. Open the notebook.
2. Choose **Runtime → Run all** (or **Run all** at the top).
3. Wait for the install and background-removal step to finish.
4. Scroll down through the three vertically stacked previews: original, checkerboard transparency, and white-background edge/halo check. The layout is designed to avoid horizontal scrolling on phone screens.

No upload, download, or individual cell selection is needed.

The notebook fetches the original Orbi.webp directly from the public GitHub repository. It does not modify the original or any repository asset. The free CPU runtime may take several minutes.

## Review

The checkerboard shows transparent areas clearly. Inspect the whole silhouette and zoom in on hair, fingers, limbs, eyes, dark outlines and clothing details. Look for missing details, leftover background, halos or jagged edges. The notebook also checks that the output has transparency and that dimensions remain unchanged.

The output is a review draft only; passing the notebook is not proof of visual quality.

## Tools and limitations

- **rembg**: open-source background-removal baseline using the CPU runtime, with alpha matting enabled to refine semi-transparent edge pixels and reduce background-colour fringes. The SVG contour is used as an additional silhouette clip; visual review is still required.
- **Google Colab**: free runtime availability and session duration are controlled by Google and are not guaranteed.
- **SAM 2**: official Meta project for promptable image/video segmentation. It requires a GPU-oriented setup and additional model checkpoint downloads, so it is intentionally not part of this simple one-click CPU preview. See https://github.com/facebookresearch/sam2.
- **GIMP**: optional follow-up tool for manual edge repair; not required to run the preview.

## Asset safeguards

- Never overwrite the originals.
- Never accept AI-regenerated or redrawn character art as a cutout.
- Preserve facial features, proportions, colors, dark outlines, fingers, hair and clothing details.
- Pilot Orbi first. Do not batch-process Milo, Nora or Tiko until Orbi passes review.
- Any production asset change must go through a separate reviewed PR.
