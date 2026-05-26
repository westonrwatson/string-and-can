export type AudioSource = "mic" | "tab" | "both";

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "listening"
  | "error";

export interface Transcript {
  text: string;
  textRu?: string;
  at: number;
}

export type ServerMessage =
  | { type: "ready" }
  | { type: "partial"; textRu: string }
  | { type: "partial_translation"; textRu: string; textEn: string }
  | { type: "final"; textRu: string; textEn: string }
  | { type: "error"; message: string };
