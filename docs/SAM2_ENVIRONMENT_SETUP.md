# Reproducible SAM2.1 environment

This setup is separate from the web app and never changes production character artwork. It prepares a local, isolated Python environment for the existing review-only inference runner.

## Official upstream and pinned source

- Meta repository: https://github.com/facebookresearch/sam2
- Pinned source commit: [2b90b9f5ceec907a1c18123530e92e794ad901a4](https://github.com/facebookresearch/sam2/commit/2b90b9f5ceec907a1c18123530e92e794ad901a4)
- Upstream currently documents Python 3.10+, PyTorch 2.5.1+, and TorchVision 0.20.1+. Install a compatible PyTorch/TorchVision pair using the official selector for the target CPU/CUDA platform: https://pytorch.org/get-started/locally/
- SAM2.1 large config: `configs/sam2.1/sam2.1_hiera_l.yaml`
- Matching official checkpoint: `sam2.1_hiera_large.pt`

The source commit is pinned so future runs do not silently change implementation. Update it only through a reviewed dependency change after checking upstream release notes and compatibility.

## Setup

From the repository root:

```bash
bash tools/setup_sam2_environment.sh
```

The script:
- Creates `.venv-sam2/` (or `ORBIT_SAM2_ENV`) without changing system Python.
- Installs the pinned upstream minimum runtime dependencies: NumPy, tqdm, Hydra Core, iopath, and Pillow.
- Requires the operator to install a platform-compatible PyTorch/TorchVision pair in that environment; it will not guess CPU/CUDA wheels.
- Clones or checks out the exact Meta SAM2 commit into `.cache/sam2/` (or `ORBIT_SAM2_SOURCE`).
- Verifies PyTorch 2.5.1+ and TorchVision 0.20.1+ before installing the pinned SAM2 source without allowing pip to replace the selected PyTorch stack.
- Verifies imports and reports CUDA availability.
- The inference runner uses hardware-aware CUDA autocast: native BF16 only when the GPU has native BF16 hardware support; otherwise CUDA FP16; CPU inference remains FP32. This distinction matters on Tesla T4: PyTorch's default `torch.cuda.is_bf16_supported()` includes emulation and may return true even though T4 has no native BF16 Tensor Cores. The selector explicitly checks `including_emulation=False`. Both image embedding and prompt prediction run inside the same autocast and inference-mode contexts, matching Meta's documented image-predictor example.
- Records the selected autocast dtype in the review manifest.
- Does not download checkpoints, prompts, or generated masks.

If the environment already exists but does not have PyTorch/TorchVision, install them with the official PyTorch selector using `.venv-sam2/bin/python -m pip`, then rerun the script.

## Checkpoint handling

Download the matching official SAM2.1 large checkpoint from the Meta SAM2 repository's checkpoint instructions. Keep it outside the repository, verify its SHA-256 against a trusted published checksum if available, and record the resulting digest in the review manifest. Do not commit model weights.

## Run only after prompt review

Export source-pixel prompts from `tools/sam2-prompt-author.html`, then independently inspect every positive/negative point against the original character image. Do not use test fixture coordinates as production prompts.

```bash
.venv-sam2/bin/python tools/run_sam2_character_review.py \\
  --prompts /absolute/path/to/reviewed-sam2-prompts.json \\
  --checkpoint /absolute/path/to/sam2.1_hiera_large.pt \\
  --config configs/sam2.1/sam2.1_hiera_l.yaml \\
  --output /absolute/path/to/sam2-review
```

No inference is run by the setup script. The runner emits three candidate masks per character and marks all for human review; it does not approve a candidate. Preserve the intentional colored rim lighting and original artwork details. See [the full human-review gate](REPRODUCIBLE_SAM2_CHARACTER_REVIEW.md).
