import type { AudioSource } from "@/lib/types";

export interface UserSettings {
  wsUrl: string;
  defaultSource: AudioSource;
  micGain: number;
  tabGain: number;
}

export const DEFAULT_SETTINGS: UserSettings = {
  wsUrl: "ws://localhost:8000/ws/transcribe",
  defaultSource: "mic",
  micGain: 1,
  tabGain: 1,
};

const STORAGE_KEY = "stringAndCanSettings";

export async function loadSettings(): Promise<UserSettings> {
  if (typeof chrome === "undefined" || !chrome.storage?.sync) {
    return { ...DEFAULT_SETTINGS };
  }

  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  const raw = stored[STORAGE_KEY] as Partial<UserSettings> | undefined;

  return {
    wsUrl: raw?.wsUrl?.trim() || DEFAULT_SETTINGS.wsUrl,
    defaultSource: raw?.defaultSource ?? DEFAULT_SETTINGS.defaultSource,
    micGain: clampGain(raw?.micGain ?? DEFAULT_SETTINGS.micGain),
    tabGain: clampGain(raw?.tabGain ?? DEFAULT_SETTINGS.tabGain),
  };
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.storage?.sync) {
    return;
  }

  await chrome.storage.sync.set({
    [STORAGE_KEY]: {
      wsUrl: settings.wsUrl.trim(),
      defaultSource: settings.defaultSource,
      micGain: clampGain(settings.micGain),
      tabGain: clampGain(settings.tabGain),
    },
  });
}

function clampGain(value: number): number {
  if (Number.isNaN(value)) return 1;
  return Math.min(2, Math.max(0, value));
}

export function healthUrlFromWs(wsUrl: string): string | null {
  try {
    const url = new URL(wsUrl);
    url.protocol = url.protocol === "wss:" ? "https:" : "http:";
    url.pathname = "/health";
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}
