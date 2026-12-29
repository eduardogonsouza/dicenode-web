import type { SceneAudio } from "@/types/tabletop";

type Queue = Pick<SceneAudio, "playlist" | "shuffle" | "repeat">;

function weightOf(id: string, seed: number) {
  let hash = seed;
  for (let index = 0; index < id.length; index += 1) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 0x01000193) >>> 0;
  }
  return Math.imul(hash ^ (hash >>> 15), 0x85ebca6b) >>> 0;
}

export function queueOrder(queue: Queue, seed: number): string[] {
  return queue.shuffle
    ? queue.playlist.toSorted((left, right) => weightOf(left, seed) - weightOf(right, seed))
    : queue.playlist;
}

export function followsQueue(playlist: readonly string[], trackId: string | null) {
  return trackId !== null && playlist.length > 1 && playlist.includes(trackId);
}

export function trackAfter(
  queue: Queue,
  current: string | null,
  step: 1 | -1,
  seed: number,
  wraps = queue.repeat,
): string | null {
  const order = queueOrder(queue, seed);
  const at = current === null ? -1 : order.indexOf(current);
  if (at < 0) {
    return order.at(step > 0 ? 0 : -1) ?? null;
  }
  const target = at + step;
  return order[target] ?? (wraps ? (order.at(step > 0 ? 0 : -1) ?? null) : null);
}
