"use client";

import {
  canDownloadTranscript,
  downloadTranscript,
} from "@/lib/downloadTranscript";
import type { TranscriptEntry } from "@/lib/types";

interface SessionControlsProps {
  isListening: boolean;
  sessionEnded: boolean;
  entries: TranscriptEntry[];
  onStart: () => void;
  onStop: () => void;
  onClear: () => void;
}

export function SessionControls({
  isListening,
  sessionEnded,
  entries,
  onStart,
  onStop,
  onClear,
}: SessionControlsProps) {
  const showPostSession = sessionEnded && !isListening;
  const showDownload =
    showPostSession && canDownloadTranscript(entries, false);

  return (
    <div className="session-controls">
      <div className="session-controls__row">
        {!isListening ? (
          <button
            type="button"
            onClick={onStart}
            className="web-pill-btn web-pill-primary session-controls__btn"
          >
            Start listening
          </button>
        ) : (
          <button
            type="button"
            onClick={onStop}
            className="web-pill-btn st-panel-strong session-controls__btn"
          >
            Stop
          </button>
        )}
        {showDownload && (
          <button
            type="button"
            onClick={() => downloadTranscript(entries)}
            className="web-pill-btn web-pill-primary session-controls__btn"
          >
            Download
          </button>
        )}
        {showPostSession && (
          <button
            type="button"
            onClick={onClear}
            className="web-pill-btn session-controls__btn"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
