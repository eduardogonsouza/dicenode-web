import type { VoiceStatus } from "@/types/sound";

const FADE_STEP_MS = 40;

export interface DriverEvents {
  onStatus: (status: VoiceStatus) => void;
  onAnchor: () => void;
  onReady: () => void;
}

export interface SoundDriver {
  finelySynced: boolean;
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  time: () => number;
  duration: () => number | null;
  setLevel: (level: number, fadeMs: number) => void;
  setLoop: (loop: boolean) => void;
  setRate: (rate: number) => void;
  close: () => void;
}

export function createFader(apply: (level: number) => void) {
  let current = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const set = (level: number) => {
    current = Math.min(1, Math.max(0, level));
    apply(current);
  };
  return {
    fade(level: number, fadeMs: number) {
      clearInterval(timer);
      const steps = Math.floor(fadeMs / FADE_STEP_MS);
      if (steps < 1) {
        set(level);
        return;
      }
      const from = current;
      let step = 0;
      timer = setInterval(() => {
        step += 1;
        set(from + ((level - from) * step) / steps);
        if (step >= steps) {
          clearInterval(timer);
        }
      }, FADE_STEP_MS);
    },
    stop: () => clearInterval(timer),
  };
}
