import { BRAND_NAME, BRAND_SLUG } from "@/lib/brand";
import { formatEntryTime } from "@/lib/formatTime";
import type { TranscriptEntry } from "@/lib/types";

export function canDownloadTranscript(
  entries: TranscriptEntry[],
  isListening: boolean
): boolean {
  if (isListening) return false;
  return entries.some(
    (e) => !e.draft && (e.text?.trim() || e.textRu?.trim())
  );
}

export function downloadTranscript(entries: TranscriptEntry[]): void {
  const committed = entries.filter((e) => !e.draft);
  if (committed.length === 0) return;

  const sessionStart = committed[0]?.at ?? Date.now();
  const blocks = committed.map((entry) => {
    const when = formatEntryTime(entry.at);
    return [
      `--- ${when} ---`,
      "",
      "English",
      entry.text.trim() || "(none)",
      "",
      "Russian",
      (entry.textRu ?? "").trim() || "(none)",
    ].join("\n");
  });

  const body = [BRAND_NAME, `Session started ${formatEntryTime(sessionStart)}`, "", ...blocks].join(
    "\n\n"
  );

  const stamp = new Date(sessionStart)
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, 19);
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${BRAND_SLUG}-${stamp}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
