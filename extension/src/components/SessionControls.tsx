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
      {!isListening ? (
        <button type="button" className="btn btn-primary" onClick={onStart}>
          Start
        </button>
      ) : (
        <button type="button" className="btn btn-danger" onClick={onStop}>
          Stop
        </button>
      )}
      {showDownload && (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => downloadTranscript(transcript)}
        >
          Download
        </button>
      )}
      {showPostSession && (
        <button type="button" className="btn btn-ghost" onClick={onClear}>
          Clear
        </button>
      )}
    </div>
  );
}
