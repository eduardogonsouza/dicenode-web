const IGNORED_DRIFT = 0.04;
const SEEK_DRIFT = 0.6;
const MAX_RATE_CHANGE = 0.05;
const CATCH_UP_SECONDS = 4;

export interface TimelineTarget {
  position: number;
  over: boolean;
}

export function timelineTarget(
  startedAt: number,
  now: number,
  duration: number,
  loop: boolean,
): TimelineTarget {
  const elapsed = Math.max(0, (now - startedAt) / 1_000);
  return loop
    ? { position: elapsed % duration, over: false }
    : { position: Math.min(elapsed, duration), over: elapsed >= duration };
}

export type Correction = { type: "none" } | { type: "rate"; rate: number } | { type: "seek" };

export function correctionFor(
  current: number,
  target: number,
  duration: number,
  loop: boolean,
): Correction {
  let drift = target - current;
  if (loop && Math.abs(drift) > duration / 2) {
    drift -= Math.sign(drift) * duration;
  }
  if (Math.abs(drift) < IGNORED_DRIFT) {
    return { type: "none" };
  }
  if (Math.abs(drift) > SEEK_DRIFT) {
    return { type: "seek" };
  }
  const change = Math.max(-MAX_RATE_CHANGE, Math.min(MAX_RATE_CHANGE, drift / CATCH_UP_SECONDS));
  return { type: "rate", rate: 1 + change };
}

export interface ClockSample {
  sentAt: number;
  masterAt: number;
  receivedAt: number;
}

export function clockOffset(samples: readonly ClockSample[]): number {
  const trip = ({ sentAt, receivedAt }: ClockSample) => receivedAt - sentAt;
  const best = samples.toSorted((left, right) => trip(left) - trip(right))[0];
  return best ? best.masterAt - (best.sentAt + best.receivedAt) / 2 : 0;
}
