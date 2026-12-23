import { useEffect, useSyncExternalStore } from "react";
import { loaders, starts } from "virtual:stamp-index";
import { PORTUGUESE } from "./catalog";

interface IconShape {
  body: string;
  size: number;
}

const COMMON_CHUNK = 0;

const shapes = new Map<string, IconShape>();
const pending = new Map<number, Promise<void>>();
const listeners = new Set<() => void>();

export const chunkOf = (name: string) =>
  name in PORTUGUESE
    ? COMMON_CHUNK
    : Math.max(
        starts.findLastIndex((start) => start <= name),
        0,
      ) + 1;

async function readChunk(chunk: number) {
  const icons = await loaders[chunk]?.();
  for (const [name, [body, size]] of Object.entries(icons?.default ?? {})) {
    shapes.set(name, { body, size });
  }
  listeners.forEach((listener) => listener());
}

function loadChunk(chunk: number): Promise<void> {
  const reading =
    pending.get(chunk) ??
    readChunk(chunk).catch((error: unknown) => {
      pending.delete(chunk);
      throw error;
    });
  pending.set(chunk, reading);
  return reading;
}

export function loadIcons(names: readonly string[]) {
  return Promise.all([...new Set(names.map(chunkOf))].map(loadChunk));
}

export async function loadStampNames(): Promise<string[]> {
  return (await import("virtual:stamp-names")).default.split(" ");
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIcon(name: string): IconShape | null {
  const snapshot = () => shapes.get(name) ?? null;
  const shape = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (!shape) {
      loadChunk(chunkOf(name)).catch(() => undefined);
    }
  }, [shape, name]);
  return shape;
}
