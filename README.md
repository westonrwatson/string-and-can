# Can & String

Live speech translated to English in the browser. Captures microphone audio, browser tab audio (for Meet/Zoom/Teams), or both — entirely free and offline after setup.

## Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend:** Python FastAPI + WebSocket
- **STT:** [Vosk](https://alphacephei.com/vosk/) Russian (default: small/fast; optional large)
- **Translation:** [Argos / CTranslate2](https://github.com/argosopentech/argos-translate) ru→en (fast, offline)
- **Pauses:** [WebRTC VAD](https://github.com/wiseman/py-webrtcvad) — adds a **period** when you stop speaking
- **Polish (optional):** [Ollama](https://ollama.com) + Gemma — off by default (adds latency)

## Prerequisites

- Node.js 18+
- Python 3.10+
- Chrome or Edge (recommended for tab audio capture)

## Setup

### 1. Python server

```bash
cd server
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Download models

From the project root:

```bash
chmod +x scripts/download-models.sh
./scripts/download-models.sh
```

This downloads the Vosk model and Argos ru→en package. The default stack is tuned for **speed** on a laptop CPU.

**Optional — more accuracy (slower):**

```bash
VOSK_MODEL=large ./scripts/download-models.sh
# then: VOSK_MODEL=large uvicorn main:app --reload --port 8000

TRANSLATOR=opus pip install torch transformers sentencepiece torchaudio
# then: TRANSLATOR=opus uvicorn ...
```

**Server env vars** (defaults shown):

| Variable | Default | Purpose |
|----------|---------|---------|
| `TRANSLATOR` | `fast` | `fast` / `argos` (CT2) or `opus` (quality) |
| `USE_VAD` | `1` | Periods when you pause speaking |
| `VOSK_MODEL` | `small` | `small` or `large` |
| `POLISH_ENABLED` | `0` | Ollama polish after each phrase |
| `VAD_MIN_SILENCE_MS` | `750` | Silence before inserting `.` |

### 3. Web app

```bash
cd web
cp .env.local.example .env.local   # optional; defaults work for local dev
npm install
```

## Run

**Terminal 1 — server:**

```bash
cd server
source .venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Terminal 2 — web:**

```bash
cd web
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Chrome side panel extension

To use a **docked side panel** instead of a full browser tab:

```bash
cd extension
npm install
npm run icons
npm run build
```

Then in Chrome: `chrome://extensions` → Developer mode → **Load unpacked** → select `extension/dist`.

Click the extension icon to open the panel on the right. Open **Settings** (⚙ in the panel, or right-click extension → Options) to test the server and grant microphone access. The Python server on port 8000 must still be running. See [extension/README.md](extension/README.md) for details.

## Using tab audio for video calls

1. Choose **Tab audio** or **Both** as the source.
2. Click **Start listening**.
3. When prompted, select the browser tab running your meeting (Meet, Zoom, Teams, etc.).
4. Enable **Share tab audio** (Chrome/Edge).
5. English translations appear as people speak Russian.

**Note:** Browsers cannot capture system-wide audio on macOS without sharing a specific tab. Safari has limited tab-audio support; use Chrome or Edge.

## Microphone only

Choose **Microphone**, grant mic permission, and speak Russian near the mic.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| “Could not connect to server” | Start `uvicorn` on port 8000 |
| “Vosk model not found” | Run `./scripts/download-models.sh` |
| No tab audio | Re-share tab with “Share tab audio” checked |
| Poor accuracy | Use a quieter room; try larger Vosk model from [vosk models](https://alphacephei.com/vosk/models) |
| Translation slow on first run | Argos downloads language data on first use |

## Health check

```bash
curl http://localhost:8000/health
```

Returns `model_ready: true` when the Vosk model is installed.

## License

Uses open-source components (Vosk, Argos Translate, Next.js). Check each project’s license for commercial use.
