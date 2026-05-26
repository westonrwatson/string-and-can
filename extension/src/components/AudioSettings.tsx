import type { AudioSource } from "@/lib/types";

interface AudioSettingsProps {
  source: AudioSource;
  onSourceChange: (source: AudioSource) => void;
  micGain: number;
  tabGain: number;
  onMicGainChange: (value: number) => void;
  onTabGainChange: (value: number) => void;
  isListening: boolean;
}

const SOURCES: { id: AudioSource; label: string }[] = [
  { id: "mic", label: "Mic" },
  { id: "tab", label: "Tab" },
  { id: "both", label: "Both" },
];

export function AudioSettings({
  source,
  onSourceChange,
  micGain,
  tabGain,
  onMicGainChange,
  onTabGainChange,
  isListening,
}: AudioSettingsProps) {
  const showMicGain = source === "mic" || source === "both";
  const showTabGain = source === "tab" || source === "both";

  return (
    <details className="audio-settings panel">
      <summary className="audio-settings__summary">Audio settings</summary>
      <div className="audio-settings__body">
        <div className="source-group">
          {SOURCES.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={isListening}
              className={`source-btn ${source === s.id ? "active" : ""}`}
              onClick={() => onSourceChange(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {showMicGain && (
          <label className="slider-label">
            Mic
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={micGain}
              disabled={isListening}
              onChange={(e) => onMicGainChange(Number(e.target.value))}
            />
          </label>
        )}
        {showTabGain && (
          <label className="slider-label">
            Tab
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={tabGain}
              disabled={isListening}
              onChange={(e) => onTabGainChange(Number(e.target.value))}
            />
          </label>
        )}

        {(source === "tab" || source === "both") && (
          <p className="hint">
            Tab capture: pick the meeting tab and enable{" "}
            <strong>Share tab audio</strong>.
          </p>
        )}
      </div>
    </details>
  );
}
