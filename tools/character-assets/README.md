# ORBIT free character cutout workflow

This is a free-first, one-click visual review workflow for the Orbi character.

## Start here

Open the [Google Colab notebook](https://colab.research.google.com/github/ryan23457542/orbit-currency-desk/blob/tools/free-character-cutout-workflow/tools/character-assets/ORBIT_Free_Character_Background_Removal.ipynb).

1. Open the notebook.
2. Choose **Runtime → Run all** (or **Run all** at the top).
3. Wait for the install and background-removal step to finish.
4. Compare the original and transparent draft displayed at the bottom. No upload or download is needed.

The notebook fetches the original Orbi.webp directly from the public GitHub repository. It does not modify the original or any repository asset. The free CPU runtime may take several minutes.

## Review

Check the whole silhouette and zoom in on hair, fingers, limbs, eyes, dark outlines and clothing details. Look for missing details, leftover background, halos or jagged edges. The output is a review draft only; passing the notebook is not proof of visual quality.

## Tools and limitations

- **rembg**: open-source background-removal baseline using the CPU runtime.
- **Google Colab**: free runtime availability and session duration are controlled by Google and are not guaranteed.
- **GIMP / SAM 2**: optional follow-up tools for manual edge repair or difficult masks; they are not part of this one-click notebook.

## Asset safeguards

- Never overwrite the originals.
- Never accept AI-regenerated or redrawn character art as a cutout.
- Preserve facial features, proportions, colors, dark outlines, fingers, hair and clothing details.
- Pilot Orbi first. Do not batch-process Milo, Nora or Tiko until Orbi passes review.
- Any production asset change must go through a separate reviewed PR.
