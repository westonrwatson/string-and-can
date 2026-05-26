import { useEffect, useRef } from "react";
import { StatusPill } from "@/components/StatusPill";
import { formatEntryTime } from "@/lib/formatTime";
import type { ConnectionStatus, Transcript } from "@/lib/types";

interface TranscriptFeedProps {
  transcript: Transcript | null;
  isListening: boolean;
  status: ConnectionStatus;
}

export function TranscriptFeed({
  transcript,
  isListening,
  status,
}: TranscriptFeedProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [transcript]);

  const empty = !transcript;

  return (
    <section className="panel panel-feed transcript-feed">
      <header className="transcript-feed__header">
        <div className="transcript-feed__header-row">
          <StatusPill status={status} />
          <h2 className="transcript-feed__title">Translation</h2>
        </div>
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
