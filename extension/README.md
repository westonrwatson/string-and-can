# Can & String — Chrome Side Panel Extension

Runs the same live RU→EN UI in **Chrome’s side panel** (docked beside your tabs). The Python server on port 8000 is still required.

## How it works

Chrome’s [Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) opens a narrow panel on the right edge of the browser. Your main page stays visible; the panel does not replace the tab.

## Build

```bash
cd extension
npm install
npm run icons    # one-time: creates PNG icons
npm run build    # output in dist/
```

## Load in Chrome

1. Start the Python server (from project root):
   ```bash
   cd server && source .venv/bin/activate && uvicorn main:app --reload --port 8000
   ```
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select the `extension/dist` folder (not `extension/` itself)

## Use

1. **Right-click the extension icon → Options** (or click ⚙ in the side panel) to open **Setup**.
2. **Test connection** to the Python server.
3. Click **Grant microphone access** (and allow macOS Chrome mic access if prompted).
4. Click **Save settings**.
5. Open the side panel, choose Mic / Tab / Both, and click **Start**.

You do **not** need `npm run dev` in `web/` for the extension—the panel is self-contained after `npm run build`.

## Rebuild after code changes

```bash
cd extension && npm run build
```

Then click **Reload** on `chrome://extensions` for this extension.

## Pin the panel

- Right-click the extension icon → ensure it’s pinned.
- View → Side panel → Can & String (Chrome menu varies by version).

## Limitations

- Still requires the local Python server (offline STT/translation).
- Tab audio: use **Tab** or **Both**, share the meeting tab with **Share tab audio**.
- Side panel width is controlled by Chrome; layout is optimized for a narrow column.
