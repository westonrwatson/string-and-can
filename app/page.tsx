"use client";

import { useCallback, useState } from "react";
import { SessionControls } from "@/components/SessionControls";
import { TranscriptFeed } from "@/components/SubtitlePanel";
import { useLiveTranscription } from "@/hooks/useLiveTranscription";
import type { AudioSource } from "@/lib/types";

export default function HomePage() {
  const [source, setSource] = useState<AudioSource>("mic");
  const [micGain, setMicGain] = useState(1);
  const [tabGain, setTabGain] = useState(1);

  const {
    status,
    error,
    entries,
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
    <main className="relative z-10 mx-auto max-w-6xl px-6 py-12 pb-10">
      <header className="site-header mb-10">
        <h1 className="brand-title">
          String<span aria-hidden="true">&amp;</span>Can
        </h1>
        <p className="site-header__tagline mt-2 st-muted">
          Live translation and transcription from Russian to English
        </p>
      </header>

      <SessionControls
        isListening={isListening}
        sessionEnded={sessionEnded}
        entries={entries}
        onStart={handleStart}
        onStop={stop}
        onClear={clearTranscript}
      />

      {error && (
        <div
          role="alert"
          className="site-error mt-6 px-4 py-3 text-lg"
        >
          {error}
        </div>
      )}

      <div className="mt-8">
        <TranscriptFeed
          entries={entries}
          isListening={isListening}
          status={status}
          source={source}
          onSourceChange={setSource}
          micGain={micGain}
          tabGain={tabGain}
          onMicGainChange={setMicGain}
          onTabGainChange={setTabGain}
        />
      </div>

    </main>
  );
}
