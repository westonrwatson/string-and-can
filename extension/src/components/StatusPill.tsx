import type { ConnectionStatus } from "@/lib/types";

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  disconnected: "Off",
  connecting: "…",
  listening: "Live",
  error: "Error",
};

interface StatusPillProps {
  status: ConnectionStatus;
}

export function StatusPill({ status }: StatusPillProps) {
  const live = status === "listening";
  return (
    <span
      className={`status-pill ${live ? "status-listening" : "status-disconnected"}`}
      aria-live="polite"
      aria-label={`Status: ${STATUS_LABELS[status]}`}
    >
      {live && <span className="status-live-dot" aria-hidden />}
      {STATUS_LABELS[status]}
    </span>
  );
}
