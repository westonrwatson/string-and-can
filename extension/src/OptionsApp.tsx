import { useCallback, useEffect, useState } from "react";
import type { AudioSource } from "@/lib/types";
import {
  getMicPermissionState,
  micStateLabel,
  openExtensionMicSettings,
  requestMicPermission,
  type MicPermissionState,
} from "@/lib/permissions";
import {
  DEFAULT_SETTINGS,
  healthUrlFromWs,
  loadSettings,
  saveSettings,
  type UserSettings,
} from "@/lib/settings";

const SOURCES: { id: AudioSource; label: string }[] = [
  { id: "mic", label: "Microphone" },
  { id: "tab", label: "Tab audio" },
  { id: "both", label: "Both" },
];

export function OptionsApp() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [micState, setMicState] = useState<MicPermissionState>("prompt");
  const [serverStatus, setServerStatus] = useState<
    "idle" | "checking" | "ok" | "error"
  >("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [micBusy, setMicBusy] = useState(false);

  const refreshMicState = useCallback(async () => {
    setMicState(await getMicPermissionState());
  }, []);

  useEffect(() => {
    loadSettings().then(setSettings);
    refreshMicState();
  }, [refreshMicState]);

  const update = <K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaveMessage("");
  };

  const handleSave = async () => {
    await saveSettings(settings);
    setSaveMessage("Settings saved.");
    setTimeout(() => setSaveMessage(""), 2500);
  };

  const handleTestServer = async () => {
    const healthUrl = healthUrlFromWs(settings.wsUrl);
    if (!healthUrl) {
      setServerStatus("error");
      setServerMessage("Invalid WebSocket URL.");
      return;
    }

    setServerStatus("checking");
    setServerMessage("");

    try {
      const res = await fetch(healthUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        status?: string;
        model_ready?: boolean;
      };
      if (data.model_ready) {
        setServerStatus("ok");
        setServerMessage("Server is running and the Russian model is ready.");
      } else {
        setServerStatus("error");
        setServerMessage(
          "Server responded but Vosk model is missing. Run scripts/download-models.sh"
        );
      }
    } catch {
      setServerStatus("error");
      setServerMessage(
        "Cannot reach server. Start: cd server && uvicorn main:app --port 8000"
      );
    }
  };

  const handleGrantMic = async () => {
    setMicBusy(true);
    const state = await requestMicPermission();
    setMicState(state);
    setMicBusy(false);

    if (state === "denied") {
      setSaveMessage("Microphone blocked. Use “Open Chrome mic settings” below.");
    } else if (state === "granted") {
      setSaveMessage("Microphone allowed.");
      setTimeout(() => setSaveMessage(""), 2500);
    }
  };

  const setupComplete =
    serverStatus === "ok" && (micState === "granted" || micState === "prompt");

  return (
    <div className="options-page">
      <header className="options-header">
        <h1 className="brand-title">Can &amp; String — Setup</h1>
        <p className="muted">
          Configure the extension before each session. Settings are saved to
          your browser.
        </p>
      </header>

      <section className={`setup-banner ${setupComplete ? "ok" : ""}`}>
        <strong>Quick checklist</strong>
        <ol>
          <li className={serverStatus === "ok" ? "done" : ""}>
            Python server running (test below)
          </li>
          <li className={micState === "granted" ? "done" : ""}>
            Microphone allowed for this extension
          </li>
          <li>Save settings, then open the side panel and press Start</li>
        </ol>
      </section>

      <section className="settings-section">
        <h2>1. Translation server</h2>
        <p className="muted">
          The local Python server must be running on your Mac.
        </p>
        <label className="field">
          <span>WebSocket URL</span>
          <input
            type="url"
            value={settings.wsUrl}
            onChange={(e) => update("wsUrl", e.target.value)}
            placeholder="ws://localhost:8000/ws/transcribe"
          />
        </label>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleTestServer}
            disabled={serverStatus === "checking"}
          >
            {serverStatus === "checking" ? "Testing…" : "Test connection"}
          </button>
        </div>
        {serverMessage && (
          <p
            className={
              serverStatus === "ok" ? "status-text ok" : "status-text error"
            }
          >
            {serverMessage}
          </p>
        )}
        <pre className="code-block">
          cd server{"\n"}
          source .venv/bin/activate{"\n"}
          uvicorn main:app --reload --port 8000
        </pre>
      </section>

      <section className="settings-section">
        <h2>2. Microphone permission</h2>
        <p className="muted">
          Required for <strong>Mic</strong> and <strong>Both</strong> sources.
          Tab-only mode uses screen share instead.
        </p>
        <p className="permission-status">
          Status:{" "}
          <span className={`pill pill-${micState}`}>
            {micStateLabel(micState)}
          </span>
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGrantMic}
            disabled={micBusy}
          >
            {micBusy ? "Requesting…" : "Grant microphone access"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={openExtensionMicSettings}
          >
            Open Chrome mic settings
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={refreshMicState}
          >
            Refresh status
          </button>
        </div>
        <p className="muted hint-mac">
          On macOS also enable{" "}
          <strong>System Settings → Privacy & Security → Microphone → Google Chrome</strong>.
        </p>
      </section>

      <section className="settings-section">
        <h2>3. Default audio (side panel)</h2>
        <div className="source-group">
          {SOURCES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`source-btn ${
                settings.defaultSource === s.id ? "active" : ""
              }`}
              onClick={() => update("defaultSource", s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Default mic volume</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.1}
            value={settings.micGain}
            onChange={(e) => update("micGain", Number(e.target.value))}
          />
        </label>
        <label className="field">
          <span>Default tab volume</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.1}
            value={settings.tabGain}
            onChange={(e) => update("tabGain", Number(e.target.value))}
          />
        </label>
        <p className="muted">
          For video calls: choose Tab or Both, then enable{" "}
          <strong>Share tab audio</strong> when Chrome asks.
        </p>
      </section>

      <footer className="options-footer">
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          Save settings
        </button>
        {saveMessage && <span className="save-msg">{saveMessage}</span>}
      </footer>
    </div>
  );
}
