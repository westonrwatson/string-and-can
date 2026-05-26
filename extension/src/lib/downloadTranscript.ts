import { formatEntryTime } from "@/lib/formatTime";
import type { Transcript } from "@/lib/types";

export function canDownloadTranscript(
  transcript: Transcript | null,
  isListening: boolean
): transcript is Transcript {
  if (isListening || !transcript) return false;
  return Boolean(transcript.text?.trim() || transcript.textRu?.trim());
}

export function downloadTranscript(transcript: Transcript): void {
  const when = formatEntryTime(transcript.at);
  const body = [
    "Can & String",
    `Recorded ${when}`,
    "",
    "English",
    transcript.text.trim() || "(none)",
    "",
    "Russian",
    (transcript.textRu ?? "").trim() || "(none)",
  ].join("\n");

  const stamp = new Date(transcript.at)
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, 19);
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `can-and-string-${stamp}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
