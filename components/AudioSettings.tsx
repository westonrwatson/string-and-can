"use client";

import type { AudioSource } from "@/lib/types";

export interface AudioSettingsProps {
  source: AudioSource;
  onSourceChange: (source: AudioSource) => void;
  micGain: number;
  tabGain: number;
  onMicGainChange: (value: number) => void;
  onTabGainChange: (value: number) => void;
  isListening: boolean;
}

const SOURCES: { id: AudioSource; label: string }[] = [
  { id: "mic", label: "Microphone" },
  { id: "tab", label: "Tab audio" },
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
    <div className="audio-settings__body">
      <div>
        <p className="audio-settings__label">Audio source</p>
        <div className="flex flex-wrap gap-2">
          {SOURCES.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={isListening}
              onClick={() => onSourceChange(s.id)}
              className={`web-pill-btn px-4 py-2 text-sm font-medium ${
                source === s.id
                  ? "web-pill-primary"
                  : "st-panel-strong st-fg"
              } disabled:cursor-not-allowed`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {(showMicGain || showTabGain) && (
        <div className="audio-settings__sliders">
          {showMicGain && (
            <label className="block">
              <span className="audio-settings__label">Mic volume</span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={micGain}
                disabled={isListening}
                onChange={(e) => onMicGainChange(Number(e.target.value))}
                className="mt-2 w-full"
              />
            </label>
          )}
          {showTabGain && (
            <label className="block">
              <span className="audio-settings__label">Tab volume</span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={tabGain}
                disabled={isListening}
                onChange={(e) => onTabGainChange(Number(e.target.value))}
                className="mt-2 w-full"
              />
            </label>
          )}
        </div>
      )}

      {(source === "tab" || source === "both") && (
        <p className="audio-settings__hint st-panel-strong st-callout px-4 py-3 text-sm st-muted">
          For video calls: share your meeting tab and enable{" "}
          <strong className="st-fg">Share tab audio</strong> in Chrome or Edge.
        </p>
      )}
    </div>
  );
}
