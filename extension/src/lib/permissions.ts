export type MicPermissionState = PermissionState | "unsupported";

export async function getMicPermissionState(): Promise<MicPermissionState> {
  if (!navigator.permissions?.query) {
    return "unsupported";
  }

  try {
    const result = await navigator.permissions.query({
      name: "microphone" as PermissionName,
    });
    return result.state;
  } catch {
    return "unsupported";
  }
}

/** Prompt for mic access (must run from a user click). */
export async function requestMicPermission(): Promise<MicPermissionState> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return await getMicPermissionState();
  } catch {
    return "denied";
  }
}

export function openExtensionMicSettings(): void {
  const site = `chrome-extension://${chrome.runtime.id}/`;
  const url = `chrome://settings/content/siteDetails?site=${encodeURIComponent(site)}`;
  chrome.tabs.create({ url });
}

export function micStateLabel(state: MicPermissionState): string {
  switch (state) {
    case "granted":
      return "Allowed";
    case "denied":
      return "Blocked";
    case "prompt":
      return "Not set — click Grant below";
    default:
      return "Unknown (use Grant to test)";
  }
}
