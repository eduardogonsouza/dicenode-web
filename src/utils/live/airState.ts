import type { LiveStatus } from "@/types/live";

export interface AirState {
  paused: boolean;
  label: string;
  detail: string | null;
}

const CUT_OFF: ReadonlySet<LiveStatus> = new Set(["offline", "unauthorized", "denied"]);

export function airState(pause: string | null, status: LiveStatus, screens: number): AirState {
  if (pause !== null) {
    return { paused: true, label: "Pausada", detail: null };
  }
  const detail = CUT_OFF.has(status)
    ? "só neste computador"
    : screens === 0
      ? "ninguém conectado"
      : null;
  return { paused: false, label: "No ar", detail };
}
