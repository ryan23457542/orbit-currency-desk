# ORBI 3D Multi-view Pilot

This is an isolated research workflow. It does not change the ORBIT app, its existing mascot artwork, or production assets.

## Goal

Generate a first **shape-only** 3D mesh for Orbi from the existing multi-view reference sheet, then inspect it against the approved character art before any rigging or app integration.

## Source of truth

- [Orbi reference folder](../../assets/characters/Orbi/)
- Primary sheet: [Orbi 4view_front_left side_back_right side.webp](../../assets/characters/Orbi/Orbi%204view_front_left%20side_back_right%20side.webp)
- The primary sheet shows front, left profile, back, and right profile views in four equal horizontal panels.
- The other two 4-view sheets are supplemental only; they contain top/bottom or differently proportioned depictions and must not be mixed into the first generation pass.

## Pipeline

1. Open the [Google Colab notebook](./orbi_multiview_colab.ipynb) and select a GPU runtime.
2. The notebook downloads the primary reference sheet directly from this repository and crops its four panels without resizing the source.
3. It uses Tencent's **Hunyuan3D-2mv** multi-view shape checkpoint with front, left, and back inputs. The right profile is retained in the crop bundle for manual comparison.
4. It exports an untextured .glb mesh plus an inspection report and a ZIP containing the outputs.
5. Inspect the GLB from front, side, back, and three-quarter views. Compare the face, heart emblem, crest, side frills, hands, feet, body proportions, and rear silhouette to the original art.

## Important quality gates

- AI-generated geometry is a draft, not an authoritative reconstruction.
- Do not accept a changed face, body silhouette, colors, heart emblem, or character identity as production art.
- Do not rig or animate until the mesh is manually reviewed and corrected.
- If the generated result is poor, stop and revise input preparation or use a Blender-assisted reconstruction; do not silently substitute another character design.
- This first pass is shape-only. Texture generation, topology cleanup, retopology, UVs, rigging, and animation are separate later stages.

## Runtime expectations and limitations

- The notebook runs in a cloud GPU runtime; a phone browser can launch it, but the phone itself does not perform GPU inference.
- A free Colab GPU is not guaranteed and may run out of memory or disconnect. Reconnect and rerun cells as needed.
- Hunyuan3D-2mv weights are large and will be downloaded by the runtime. The first setup can take a while.
- The model repository is distributed under Tencent's Hunyuan community license. Review the current model card and license before commercial use or redistribution: https://huggingface.co/tencent/Hunyuan3D-2mv
- The assistant cannot execute the Colab GPU job from this chat. The notebook prepares a repeatable run; its output can then be inspected in a follow-up.

## Upstream references

- https://github.com/Tencent-Hunyuan/Hunyuan3D-2
- https://huggingface.co/tencent/Hunyuan3D-2mv
- https://www.blender.org/