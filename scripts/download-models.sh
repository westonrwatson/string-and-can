#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODELS_DIR="$ROOT/server/models"

# small (~45MB, fast) or large (~1.8GB, accurate)
VOSK_PROFILE="${VOSK_MODEL:-small}"

download_vosk() {
  local name="$1"
  local url="https://alphacephei.com/vosk/models/${name}.zip"
  local path="$MODELS_DIR/$name"
  if [[ -d "$path" ]]; then
    echo "Vosk model already present: $name"
    return
  fi
  echo "Downloading $name..."
  local tmp_zip
  tmp_zip="$(mktemp).zip"
  curl -L --progress-bar -o "$tmp_zip" "$url"
  unzip -q "$tmp_zip" -d "$MODELS_DIR"
  rm "$tmp_zip"
  echo "Installed $path"
}

mkdir -p "$MODELS_DIR"

if [[ "$VOSK_PROFILE" == "large" ]]; then
  download_vosk "vosk-model-ru-0.42"
else
  download_vosk "vosk-model-small-ru-0.22"
fi

echo ""
echo "Installing fast Argos ru→en (CTranslate2)..."
if [[ -d "$ROOT/server/.venv" ]]; then
  source "$ROOT/server/.venv/bin/activate"
elif [[ -d "$ROOT/.venv" ]]; then
  source "$ROOT/.venv/bin/activate"
fi

pip install -q -r "$ROOT/server/requirements.txt"

cd "$ROOT/server"
TRANSLATOR=fast python3 - <<'PY'
from translate.fast import warmup

warmup()
print("Fast translator ready.")
PY

echo ""
echo "Defaults: small Vosk + fast Argos + WebRTC VAD (periods on pause)."
echo ""
echo "Optional:"
echo "  VOSK_MODEL=large ./scripts/download-models.sh"
echo "  TRANSLATOR=opus pip install torch transformers sentencepiece  # quality, slower"
echo "  POLISH_ENABLED=1  +  ollama pull gemma2:2b"
echo ""
echo "Start:"
echo "  cd server && source .venv/bin/activate && uvicorn main:app --reload --port 8000"
