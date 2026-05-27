export type AudioSource = "mic" | "tab" | "both";

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "listening"
  | "error";

/** One phrase in the session log (draft = live partial at the bottom). */
export interface TranscriptEntry {
  id: string;
  text: string;
  textRu?: string;
  at: number;
  draft?: boolean;
}
