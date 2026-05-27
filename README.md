# String&Can

Live Russian → English translation in the browser. Captures microphone, meeting tab audio (Meet/Zoom/Teams), or both.

## Stack

- **Next.js 15** — UI and API routes
- **Deepgram** — live Russian speech-to-text
- **Groq** — Russian → English translation (API keys stay on the server)

## Prerequisites

- Node.js 18+
- Chrome or Edge (for tab audio)
- [Deepgram](https://console.deepgram.com/) and [Groq](https://console.groq.com/) API keys

## Setup

```bash
cp .env.local.example .env.local
npm install
```

Add keys to `.env.local`:

| Variable | Description |
|----------|-------------|
| `DEEPGRAM_API_KEY` | Deepgram console → API Keys |
| `GROQ_API_KEY` | Groq console → API Keys |

## Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
curl http://localhost:3000/api/health
# {"status":"ok","deepgram":true,"groq":true}
```

## Deploy on Vercel

1. Push this repo to GitHub.
2. [vercel.com](https://vercel.com) → **Import** the repository.
3. Framework is auto-detected (Next.js). **Root Directory:** leave as `.` (repo root).
4. Add environment variables: `DEEPGRAM_API_KEY`, `GROQ_API_KEY`.
5. Deploy.

No separate backend host is required.

## Using tab audio

1. Choose **Tab audio** or **Both**.
2. Click **Start listening**.
3. Select the meeting tab and enable **Share tab audio** (Chrome/Edge).

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `deepgram: false` on `/api/health` | Set `DEEPGRAM_API_KEY` in `.env.local` and redeploy |
| `groq: false` on `/api/health` | Set `GROQ_API_KEY` |
| No tab audio | Re-share the tab with audio enabled |
| Missing phrases in log | Pause briefly between sentences so Deepgram can finalize each phrase |

## License

Uses open-source components. Check each provider’s terms for commercial use.
