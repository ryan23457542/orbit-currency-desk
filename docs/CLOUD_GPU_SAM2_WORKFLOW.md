# Cloud GPU workflow for phone-accessible SAM2.1 review

**Status:** The source-pixel prompt JSON has been authored, structurally validated, and visually reviewed by the user for all four characters. The user confirmed all character placements, including Nora's four intentional decorative-star positive points. No cloud instance has been rented, no checkpoint has been downloaded, and no SAM2 inference or mask approval has occurred.

## Goal and cost boundary

Use an on-demand Linux/NVIDIA cloud instance for the short SAM2.1 inference task. Keep the existing midrange 32-bit Android phone as the browser-based prompt/review device; it does not run PyTorch, CUDA, or SAM2.

- GPU provider to evaluate only after prompts are ready: [PowerPod India GPU board](https://powerpod.si/in/gpus). On 2026-12-31 its live board listed RTX 3060 12 GB from ₹9/hour and RTX A4000 16 GB from ₹13/hour. These are lowest listed host prices, not guaranteed quotes. The provider says GPU time is billed by the second and India accounts can add credits by UPI. Recheck the exact host price, billing granularity, disk charges, network transfer, taxes/payment terms, and availability before starting. Price and host availability can change.
- 12 GB is a low-cost trial target, not a guarantee that the large checkpoint will fit. Prefer 16 GB if the 12 GB instance reports CUDA out-of-memory.
- Do not rent a GPU while prompts, scripts, or the review plan are still being prepared.
- Start the instance only when ready to work. Stop/terminate it immediately after packaging and downloading the review bundle. Confirm that persistent disks and reserved IPs are not continuing to bill.
- Set a small prepaid balance or spending limit where the provider supports it. Never leave an instance running idle.

## Prompt authoring before GPU rental (CPU-only)

Do not rent a GPU just to author prompts. The prompt-author page uses browser canvas and the registered production WebP files; it does not need PyTorch, CUDA, or SAM2 inference. Use a short-lived, CPU-only GitHub Codespace as the first option when the phone cannot access a trusted local copy of the tools.

1. Open the repository's [Create a codespace page](https://github.com/codespaces/new?repo=1514536669) while signed in to the GitHub account that owns the repository. Choose the `main` branch and the smallest available machine (2 cores is sufficient for serving static files). Do not select a GPU or install model weights.
2. In the Codespaces terminal, run:
   ```bash
   python3 -m http.server 8000 --bind 0.0.0.0
   ```
3. Open the **Ports** panel, add port `8000` if it is not detected, and confirm its visibility is **Private**. Never change it to Public. GitHub's private forwarded ports require GitHub authentication and are accessible only to the Codespace creator.
4. Open the private forwarded HTTPS URL and append `/tools/sam2-prompt-author.html`. Sign in to GitHub in the phone browser if prompted. Confirm all four registered production WebP files load before placing any points.
5. Author and review source-pixel prompts for Orbi, Milo, Tiko, and Nora. Export `sam2-prompts.json` to the phone. Keep the file private; it contains the manually selected coordinates.
6. Stop the Codespace when finished. Do not leave it running in the background.

GitHub documents a personal-account allowance of 120 Codespaces core-hours and 15 GB-month storage on Free accounts (180 core-hours and 20 GB-month on Pro). A 2-core Codespace consumes two core-hours per active hour. This quota is shared across Codespaces on the account, and organization-owned repositories may have different billing. Check the account's current usage before creating one; do not enable paid overage merely for this workflow. See [GitHub Codespaces billing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces) and [private port forwarding](https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace).

The private Codespaces port workflow has now been used successfully from the user's Android phone. All four registered production WebP files loaded, and the user visually confirmed the prompt placements for Orbi, Milo, Tiko, and Nora, including all four Nora stars. This verifies the user's actual device/browser and this private Codespaces setup; it is not a claim of universal mobile-browser compatibility. The browser regression suite separately verifies phone-sized layouts and the GitHub Pages project-prefix path. If Codespaces is unavailable in a future session, use the authenticated Jupyter Server Proxy or provider browser desktop described below. Never publish these development tools as a public GitHub Pages page.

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

Upload the reviewed `sam2-prompts.json` to the cloud instance. Do not use test fixture coordinates from CI as production prompts. Before loading the SAM2 model, the runner validates all four character entries, positive-point requirements, label/coordinate pairing, finite source-pixel bounds, and any bounding boxes. A malformed entry stops the run before model initialization or GPU inference. The runner composites each RGBA source onto a neutral-gray RGB background instead of silently dropping alpha, then constrains every candidate mask to the source's nonzero-alpha support. Partially transparent antialiased rim pixels remain eligible; fully transparent pixels cannot be selected.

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

The user has visually accepted all 83 prompt points across the four characters; this is prompt-placement acceptance only. The CI suite validates scripts, packaging gates, and phone-sized project-path loading. CI and prompt review do not prove cloud GPU availability, successful inference, mask quality, or mask approval. Those require an actual GPU run and a separate human review of all candidate masks.
