import { useCallback, useEffect, useState } from "react";
import { AudioSettings } from "@/components/AudioSettings";
import { SessionControls } from "@/components/SessionControls";
import { TranscriptFeed } from "@/components/SubtitlePanel";
import { useLiveTranscription } from "@/hooks/useLiveTranscription";
import { getMicPermissionState } from "@/lib/permissions";
import { loadSettings } from "@/lib/settings";
import type { AudioSource } from "@/lib/types";

function openSettings() {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  }
}

export function App() {
  const [source, setSource] = useState<AudioSource>("mic");
  const [micGain, setMicGain] = useState(1);
  const [tabGain, setTabGain] = useState(1);
  const [micHint, setMicHint] = useState<string | null>(null);

  useEffect(() => {
    loadSettings().then((s) => {
      setSource(s.defaultSource);
      setMicGain(s.micGain);
      setTabGain(s.tabGain);
    });
    getMicPermissionState().then((state) => {
      if (state === "denied") {
        setMicHint("Microphone blocked — open Settings to allow.");
      } else if (state === "prompt") {
        setMicHint("Set up microphone in Settings before first use.");
      }
    });
  }, []);

  const {
    status,
    error,
    transcript,
    isListening,
    sessionEnded,
    start,
    stop,
    clearTranscript,
  } = useLiveTranscription();

  const handleStart = useCallback(() => {
    start(source, micGain, tabGain);
  }, [start, source, micGain, tabGain]);

  return (
    <div className="app">
      <header className="header header-row">
        <div>
          <h1 className="brand-title">Can &amp; String</h1>
          <p className="muted site-header__tagline">
            Live translation and transcription from Russian to English
          </p>
        </div>
        <button
          type="button"
          className="btn-icon"
          title="Settings"
          onClick={openSettings}
          aria-label="Open settings"
        >
          ⚙
        </button>
      </header>

      {micHint && (source === "mic" || source === "both") && (
        <button type="button" className="setup-banner-inline" onClick={openSettings}>
          {micHint}
        </button>
      )}

      <SessionControls
        isListening={isListening}
        sessionEnded={sessionEnded}
        transcript={transcript}
        onStart={handleStart}
        onStop={stop}
        onClear={clearTranscript}
      />

      {error && <div className="error-banner">{error}</div>}

      <TranscriptFeed
        transcript={transcript}
        isListening={isListening}
        status={status}
      />

      <AudioSettings
        source={source}
        onSourceChange={setSource}
        micGain={micGain}
        tabGain={tabGain}
        onMicGainChange={setMicGain}
        onTabGainChange={setTabGain}
        isListening={isListening}
      />

      <p className="footer muted">
        <button type="button" className="link-btn" onClick={openSettings}>
          Open setup &amp; permissions
        </button>
      </p>
    </div>
  );
}
