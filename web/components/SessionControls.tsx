"use client";

import {
  canDownloadTranscript,
  downloadTranscript,
} from "@/lib/downloadTranscript";
import type { Transcript } from "@/lib/types";

interface SessionControlsProps {
  isListening: boolean;
  sessionEnded: boolean;
  transcript: Transcript | null;
  onStart: () => void;
  onStop: () => void;
  onClear: () => void;
}

export function SessionControls({
  isListening,
  sessionEnded,
  transcript,
  onStart,
  onStop,
  onClear,
}: SessionControlsProps) {
  const showPostSession = sessionEnded && !isListening;
  const showDownload =
    showPostSession && canDownloadTranscript(transcript, false);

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
            onClick={() => downloadTranscript(transcript)}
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
