"use client";

import { useEffect, useRef, useState } from "react";
import { AudioSettings, type AudioSettingsProps } from "@/components/AudioSettings";
import { StatusPill } from "@/components/StatusPill";
import { formatEntryTime } from "@/lib/formatTime";
import type { ConnectionStatus, TranscriptEntry } from "@/lib/types";

interface TranscriptFeedProps extends AudioSettingsProps {
  entries: TranscriptEntry[];
  isListening: boolean;
  status: ConnectionStatus;
}

export function TranscriptFeed({
  entries,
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
  }, [entries]);

  const committed = entries.filter((e) => !e.draft);
  const draft = entries.find((e) => e.draft);
  const empty = committed.length === 0 && !draft;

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

        {committed.map((entry) => (
          <article key={entry.id} className="transcript-entry">
            <time
              className="transcript-entry__time"
              dateTime={new Date(entry.at).toISOString()}
            >
              {formatEntryTime(entry.at)}
            </time>
            {entry.text ? (
              <p className="transcript-flow__text-en" lang="en">
                {entry.text}
              </p>
            ) : null}
            {entry.textRu ? (
              <p className="transcript-flow__text-ru" lang="ru">
                {entry.textRu}
              </p>
            ) : null}
          </article>
        ))}

        {draft && (
          <article
            className={`transcript-entry transcript-flow transcript-flow--live${
              draft.draft ? " transcript-entry--draft" : ""
            }`}
          >
            <time
              className="transcript-entry__time"
              dateTime={new Date(draft.at).toISOString()}
            >
              {isListening ? "Live" : formatEntryTime(draft.at)}
            </time>
            {draft.text ? (
              <p className="transcript-flow__text-en" lang="en">
                {draft.text}
              </p>
            ) : draft.textRu ? (
              <p className="transcript-flow__text-en transcript-flow__text-en--pending">
                Translating…
              </p>
            ) : null}
            {draft.textRu ? (
              <p className="transcript-flow__text-ru" lang="ru">
                {draft.textRu}
              </p>
            ) : null}
          </article>
        )}
      </div>
    </section>
  );
}
