#!/usr/bin/env bash
set -Eeuo pipefail

# Reproducible, isolated Meta SAM2.1 setup for ORBIT's review-only pipeline.
# Install a compatible PyTorch/TorchVision build first using https://pytorch.org/get-started/locally/.
# This script intentionally does not download model weights or alter the system Python.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_DIR="${ORBIT_SAM2_ENV:-$ROOT/.venv-sam2}"
SAM2_DIR="${ORBIT_SAM2_SOURCE:-$ROOT/.cache/sam2}"
SAM2_COMMIT="2b90b9f5ceec907a1c18123530e92e794ad901a4"
PYTHON_BIN="${PYTHON:-python3}"

command -v "$PYTHON_BIN" >/dev/null 2>&1 || {
  echo "Python 3.10+ is required. Set PYTHON to the intended interpreter." >&2
  exit 1
}
"$PYTHON_BIN" -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 10) else "Python 3.10+ is required")'

if [[ ! -d "$ENV_DIR" ]]; then
  "$PYTHON_BIN" -m venv "$ENV_DIR"
fi
PY="$ENV_DIR/bin/python"
PIP="$ENV_DIR/bin/pip"

"$PY" -m pip install --upgrade pip
# Match Meta's required dependencies while deliberately excluding torch and
# torchvision: those must be selected for the operator's actual CPU/CUDA stack.
"$PIP" install "numpy>=1.24.4" "tqdm>=4.66.1" "hydra-core>=1.3.2" "iopath>=0.1.10" "pillow>=9.4.0" "setuptools>=61"

if ! "$PY" -c 'import torch, torchvision; ver=lambda s: tuple(map(int, s.split("+")[0].split(".")[:3])); assert ver(torch.__version__) >= (2, 5, 1); assert ver(torchvision.__version__) >= (0, 20, 1)' >/dev/null 2>&1; then
  cat >&2 <<'EOF'
A compatible PyTorch/TorchVision pair is missing from this isolated environment.
Install the correct CPU/CUDA build from https://pytorch.org/get-started/locally/
using this environment's interpreter, then rerun this script:
  .venv-sam2/bin/python -m pip install <officially-selected torch and torchvision packages>
EOF
  exit 2
fi

if [[ ! -d "$SAM2_DIR/.git" ]]; then
  mkdir -p "$(dirname "$SAM2_DIR")"
  git clone https://github.com/facebookresearch/sam2.git "$SAM2_DIR"
fi
git -C "$SAM2_DIR" fetch --no-tags origin "$SAM2_COMMIT"
git -C "$SAM2_DIR" checkout --detach "$SAM2_COMMIT"
ACTUAL_COMMIT="$(git -C "$SAM2_DIR" rev-parse HEAD)"
[[ "$ACTUAL_COMMIT" == "$SAM2_COMMIT" ]] || {
  echo "SAM2 checkout mismatch: expected $SAM2_COMMIT, got $ACTUAL_COMMIT" >&2
  exit 3
}

SAM2_BUILD_CUDA=0 "$PIP" install --no-deps --no-build-isolation -e "$SAM2_DIR"
"$PY" - <<'PY'
import torch
import torchvision
from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor
print("PyTorch:", torch.__version__)
print("TorchVision:", torchvision.__version__)
print("CUDA available:", torch.cuda.is_available())
print("SAM2 image predictor import: OK")
PY

cat <<EOF
SAM2.1 environment prepared.
Python: $("$PY" --version)
Environment: $ENV_DIR
SAM2 source: $SAM2_DIR
SAM2 commit: $ACTUAL_COMMIT

Next:
1. Download the official SAM2.1 checkpoint outside the repository.
2. Verify and record its SHA-256.
3. Author and review prompts for every character.
4. Run tools/run_sam2_character_review.py using $PY.
EOF
