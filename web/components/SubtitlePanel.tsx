"use client";

import { useEffect, useRef, useState } from "react";
import { AudioSettings, type AudioSettingsProps } from "@/components/AudioSettings";
import { StatusPill } from "@/components/StatusPill";
import { formatEntryTime } from "@/lib/formatTime";
import type { ConnectionStatus, Transcript } from "@/lib/types";

interface TranscriptFeedProps extends AudioSettingsProps {
  transcript: Transcript | null;
  isListening: boolean;
  status: ConnectionStatus;
}

export function TranscriptFeed({
  transcript,
  isListening,
  status,
  ...audio
}: TranscriptFeedProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [audioOpen, setAudioOpen] = useState(false);

  useEffect(() => {
    if (isListening) setAudioOpen(false);
  }, [isListening]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [transcript]);

  const empty = !transcript;

  return (
    <section className="web-surface transcript-feed">
      <header className="transcript-feed__header web-surface-header">
        <div className="transcript-feed__header-row">
          <div className="transcript-feed__header-start">
            <StatusPill status={status} />
            <h2 className="transcript-feed__title">Translation</h2>
          </div>
          <button
            type="button"
            className={`web-square-btn${
              audioOpen ? " web-square-btn--active" : ""
            }`}
            aria-expanded={audioOpen}
            aria-controls="audio-settings-panel"
            aria-label="Audio settings"
            title="Audio settings"
            disabled={isListening}
            onClick={() => setAudioOpen((open) => !open)}
          >
            <span className="web-square-btn__icon" aria-hidden="true">
              ⚙
            </span>
          </button>
        </div>

        {audioOpen && !isListening && (
          <div
            id="audio-settings-panel"
            className="audio-settings-panel"
            role="region"
            aria-label="Audio settings"
          >
            <AudioSettings {...audio} isListening={isListening} />
          </div>
        )}
      </header>

      <div ref={scrollRef} className="transcript-feed__list">
        {empty && (
          <p
            className={
              isListening
                ? "transcript-feed__empty transcript-feed__empty--waiting"
                : "transcript-feed__empty transcript-feed__empty--idle"
            }
          >
            {isListening
              ? "Waiting for speech…"
              : "Start listening to see live translation."}
          </p>
        )}

        {transcript && (
          <article
            className={`transcript-flow${isListening ? " transcript-flow--live" : ""}`}
          >
            <time
              className="transcript-entry__time"
              dateTime={new Date(transcript.at).toISOString()}
            >
              {formatEntryTime(transcript.at)}
            </time>
            {transcript.text ? (
              <p className="transcript-flow__text-en" lang="en">
                {transcript.text}
              </p>
            ) : null}
            {transcript.textRu ? (
              <p className="transcript-flow__text-ru" lang="ru">
                {transcript.textRu}
              </p>
            ) : null}
          </article>
        )}
      </div>
    </section>
  );
}
