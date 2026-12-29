# ORBIT mascot reference cropper

Open `character-reference-cropper.html` in a modern browser and select the original transparent PNG reference artwork.

The tool accepts only the exact **1212 × 1297** source dimensions recorded in `assets/characters/reference/rig-manifest.json`. It exports four PNG files using the source's exact pixel rectangles:

| Character | X | Y | Width | Height |
|---|---:|---:|---:|---:|
| Orbi | 0 | 0 | 606 | 648 |
| Milo | 606 | 0 | 606 | 648 |
| Nora | 0 | 648 | 606 | 649 |
| Tiko | 606 | 648 | 606 | 649 |

The lower row is 649 pixels high because the source image has an odd total height. Do not change these rectangles to equal-height halves.

## Fidelity and scope

- The cropper uses canvas pixel-coordinate extraction and PNG export. This preserves the crop rectangle and visible artwork, but canvas re-encoding is not guaranteed to preserve every raw RGBA sample or hidden RGB values beneath fully transparent pixels.
- It does not redraw, recolor, trim, resize, or retouch the source artwork.
- It reports whether any source pixels use alpha transparency.
- It is a local authoring aid; the selected image is processed in the browser and is not uploaded.
- The resulting quadrant images are whole-character source crops, **not** separated animation layers.
- Do not animate eyes, mouth, arms, or legs by overlaying crops on the intact character. Build and inspect clean occlusion underlays and isolated cutouts first.

The tool is intentionally dependency-free and does not modify the live companion UI.
