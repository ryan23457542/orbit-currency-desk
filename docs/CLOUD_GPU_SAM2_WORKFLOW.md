# Cloud GPU workflow for phone-accessible SAM2.1 review

**Status:** Prepared workflow only. No cloud instance has been rented, no checkpoint has been downloaded, no prompts have been authored, and no SAM2 inference or mask approval has occurred.

## Goal and cost boundary

Use an on-demand Linux/NVIDIA cloud instance for the short SAM2.1 inference task. Keep the existing midrange 32-bit Android phone as the browser-based prompt/review device; it does not run PyTorch, CUDA, or SAM2.

- First provider to evaluate: [PowerPod India GPU board](https://powerpod.si/in/gpus). Its live board showed RTX 3060 12 GB from ₹9/hour on 2026-12-31; the provider says GPU time is billed by the second and India accounts can add credits by UPI. Recheck the exact host price, billing granularity, disk charges, network transfer, taxes/payment terms, and availability before starting. Price and host availability can change.
- 12 GB is a low-cost trial target, not a guarantee that the large checkpoint will fit. Prefer 16 GB if the 12 GB instance reports CUDA out-of-memory.
- Do not rent a GPU while prompts, scripts, or the review plan are still being prepared.
- Start the instance only when ready to work. Stop/terminate it immediately after packaging and downloading the review bundle. Confirm that persistent disks and reserved IPs are not continuing to bill.
- Set a small prepaid balance or spending limit where the provider supports it. Never leave an instance running idle.

## Phone workflow and secure access

The production GitHub Pages build deliberately excludes the development-only `tools/` directory. Do not weaken that boundary or publish QA tools into the production PWA just to make them reachable.

PowerPod lists ready-made PyTorch + JupyterLab and a browser-based Linux desktop. Prefer JupyterLab for terminal/file upload/download; first verify whether the rented image has authenticated local-port proxy support (for example, Jupyter Server Proxy). If it does, use that authenticated proxy to view the cloned repository's local review tools from the phone. If it does not, use the provider's browser-based Linux desktop to open the tools inside the remote machine and interact with that desktop from the phone. An equivalent authenticated temporary tunnel is also acceptable. Do not expose an unauthenticated `python -m http.server` port to the public internet.

1. From the phone browser, open the provider's authenticated preview for the cloud instance and load `tools/sam2-prompt-author.html`.
2. Author real source-pixel positive/negative prompts for Orbi, Milo, Tiko, and Nora. Inspect each point against the original image. The prompt author is not a segmentation tool.
3. Export `sam2-prompts.json` to the phone, then upload that file into the cloud instance using the provider's authenticated file-upload interface.
4. After inference and packaging, download the ZIP to the phone and extract it.
5. Open `tools/character-mask-reviewer.html` through the same protected preview. Load the exact registered production WebP, then load each candidate binary PNG from the extracted ZIP. Inspect the green overlay and diagnostics. Also open the checker/light/dark overlay PNGs directly on the phone.
6. Keep every decision pending until a human has inspected all candidates. Do not approve based only on a model score, pixel count, or connected-component statistic.

The review tools resolve asset URLs relative to their own page, so they work under a repository/project URL prefix as well as a root-mounted local server. The browser regression test exercises the project-prefix case. This does not make the tools part of the production Pages build.

## Cloud instance preparation

Choose a Linux x86_64 image with a working NVIDIA driver and a GPU listing whose VRAM and hourly price have been checked. A 12 GB RTX 3060 is the first low-cost trial; a 16 GB GPU is the fallback if memory is insufficient.

Before renting, compare the live RTX 3060 12 GB offer with the RTX A4000 16 GB offer; the latter may cost only a little more and offers extra memory headroom. Prefer a reliable host and a browser-access method that works on the phone over the absolute lowest price. Select the ready-made **PyTorch + JupyterLab** image if using the notebook workflow.

After the instance is ready, open its authenticated terminal:

```bash
nvidia-smi
git clone https://github.com/ryan23457542/orbit-currency-desk.git
cd orbit-currency-desk
python3 --version
```

Use Python 3.10 or newer. Create the isolated environment and install the PyTorch/TorchVision CUDA pair selected for the instance's actual driver/runtime using the official selector at https://pytorch.org/get-started/locally/:

```bash
python3 -m venv .venv-sam2
.venv-sam2/bin/python -m pip install --upgrade pip
# Install the exact compatible torch + torchvision command from the official selector here.
```

Then run the repository's pinned setup:

```bash
ORBIT_SAM2_ENV="$PWD/.venv-sam2" bash tools/setup_sam2_environment.sh
.venv-sam2/bin/python -c "import torch; print(torch.__version__); print(torch.cuda.is_available()); print(torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CUDA unavailable')"
```

Do not continue unless CUDA is available and the expected GPU is reported. The setup script intentionally does not guess a PyTorch CUDA wheel and does not download model weights.

Download the official matching SAM2.1 large checkpoint following Meta's instructions: https://github.com/facebookresearch/sam2. Keep it outside the repository, verify its SHA-256 against a trusted official checksum if one is published, and record the digest. Do not commit the checkpoint.

## Inference and packaging

Upload the reviewed `sam2-prompts.json` to the cloud instance. Do not use test fixture coordinates from CI as production prompts. Before loading the SAM2 model, the runner validates all four character entries, positive-point requirements, label/coordinate pairing, finite source-pixel bounds, and any bounding boxes. A malformed entry stops the run before model initialization or GPU inference.

```bash
.venv-sam2/bin/python tools/run_sam2_character_review.py \
  --prompts /absolute/path/to/sam2-prompts.json \
  --checkpoint /absolute/path/to/sam2.1_hiera_large.pt \
  --config configs/sam2.1/sam2.1_hiera_l.yaml \
  --device cuda \
  --output "$PWD/artifacts/sam2-review"

.venv-sam2/bin/python tools/package_sam2_review.py \
  --input "$PWD/artifacts/sam2-review" \
  --output "$PWD/artifacts/orbit-sam2-review.zip"
```

The package command is a gate, not an approval. It verifies:
- Exactly four registered characters and three candidates per character.
- All 12 candidates remain `PENDING` and all character reviews remain `PENDING_HUMAN_REVIEW`.
- Every candidate mask exists and matches its recorded SHA-256.
- Every candidate has checker, light, and dark overlays.
- The manifest remains explicitly `REVIEW_REQUIRED_NOT_PRODUCTION_APPROVED`.

The ZIP contains the manifest, 12 binary masks, 36 overlays, and review instructions. It excludes model weights and does not change production artwork.

## Human review requirements

For all four characters and all three candidates:

- Compare the mask against the exact production source at native size and high zoom.
- Inspect checkerboard, light, and dark backgrounds; inspect outer silhouette, hair/ears/accessories, hands/feet, thin structures, internal holes, detached fragments, crop edges, and occlusion boundaries.
- Preserve the intentional rim lighting: Orbi and Tiko cyan, Milo blue, Nora green/cyan. Do not clean these colored edges away as alpha fringe.
- Never reconstruct hidden/occluded pixels from a mask.
- Record reasons for any rejection or future manual refinement. Model confidence is not human approval.
- Keep raw candidate masks and provenance unchanged. A separate reviewed output must be revalidated before any production use.

## Stop conditions

Stop the cloud instance without proceeding if CUDA is unavailable, the checkpoint/config do not match, the prompt JSON is incomplete or out of bounds, the model repeatedly runs out of memory, or the provider cannot offer authenticated phone access to the review tools. Diagnose first; do not spend by repeatedly retrying.

## Provider and browser references

- PowerPod India GPU board and current INR prices: https://powerpod.si/in/gpus
- PowerPod JupyterLab workflow and ready-made PyTorch environment: https://powerpod.si/use-cases/jupyter-notebook
- Jupyter Server Proxy authenticated local-port routing: https://jupyter-server-proxy.readthedocs.io/latest/arbitrary-ports-hosts.html
- JupyterLab HTML and file handling: https://jupyterlab.readthedocs.io/en/stable/user/file_formats.html and https://jupyterlab.readthedocs.io/en/stable/user/files.html

## Current evidence state

The CI suite can validate the scripts, packaging gate, and phone-sized project-path loading. CI does not prove cloud GPU availability, successful inference, good masks, or human approval. Those require an actual paid run and visual review.
