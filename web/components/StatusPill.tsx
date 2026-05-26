import type { ConnectionStatus } from "@/lib/types";

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  disconnected: "Off",
  connecting: "…",
  listening: "Live",
  error: "Error",
};

const STATUS_CLASS: Record<ConnectionStatus, string> = {
  disconnected: "status-pill--off",
  connecting: "status-pill--off",
  listening: "status-pill--live",
  error: "status-pill--off",
};

interface StatusPillProps {
  status: ConnectionStatus;
}

export function StatusPill({ status }: StatusPillProps) {
  return (
    <span
      className={`status-pill ${STATUS_CLASS[status]}`}
      aria-live="polite"
      aria-label={`Status: ${STATUS_LABELS[status]}`}
    >
      {status === "listening" && <span className="status-live-dot" aria-hidden />}
      {STATUS_LABELS[status]}
    </span>
  );
}
