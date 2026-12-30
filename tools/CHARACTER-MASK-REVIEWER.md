# Character mask reviewer

Open `tools/character-mask-reviewer.html` directly in a modern browser. It has no external dependencies and does not upload selected files.

## Review a mask

1. Load the exact character PNG at its native dimensions. Full-body images and view crops are supported; the tool does not assume a fixed character size.
2. Load the matching mask JSON from `assets/characters/reference/`.
3. Select a named polygon and drag its vertices over the source image at native coordinates.
4. Use the zoom control (100–250%) for edge inspection and adjust mask opacity (0–60%) so source pixels remain visible beneath the polygon.
5. Switch the preview background between checkerboard, light and dark to inspect transparent edges and halos against contrasting surfaces.
6. Use Undo for the most recent vertex move. Export the edited JSON when the outline has been reviewed.
7. Re-open the exported JSON and inspect the layer/composite separately before accepting it.

The SAM2 import also reports foreground-pixel count, percentage coverage, 8-connected component count, foreground bounding box, crop-border pixel count, largest connected-component size, and count of tiny components (four pixels or fewer). Empty/full-frame masks and any crop-edge contact are flagged for inspection; edge contact can indicate a clipped segmentation but is not automatically an error. The tiny-component count can help reveal isolated speckles, while the largest-component size gives a simple scale reference; neither is a universal quality threshold. These statistics help spot obvious export mistakes but do not validate semantic boundaries or certify segmentation quality. The tool validates basic polygon shape and coordinate bounds against the dimensions declared by the matching source image. It supports different source dimensions and does not assume the earlier 606 × 648/649 quadrant layout. It does not validate alpha fringes, occlusion reconstruction, or motion safety. It does not create an underlay, animate a layer, or change `productionReady`. Treat every export as authoring-only until the neutral composite is visually indistinguishable from the source and the full motion envelope has been reviewed.

## Safety

- Work from the supplied exact crop; do not redraw or recolor source pixels.
- Do not overlay extracted features on the intact source because duplicate details remain underneath.
- The current generic inpainting underlay is rejected. This reviewer does not solve that problem.
- Keep the live companion unchanged until separate visual approval is recorded.
