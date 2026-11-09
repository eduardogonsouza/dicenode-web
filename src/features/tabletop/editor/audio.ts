import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import type { AudioLibraryItem, TabletopScene } from "@/types/tabletop";
import { loadAudio } from "./persistence";

const PREFERENCES_KEY = "dicenode-audio";
const FADE_MS = 1_200;
const FADE_STEP_MS = 50;

const storedPreferences = z
  .object({ volume: z.number().min(0).max(1).catch(0.8), muted: z.boolean().catch(false) })
  .catch({ volume: 0.8, muted: false });

type Preferences = z.output<typeof storedPreferences>;

interface Playing {
  key: string;
  element: HTMLAudioElement;
  volume: number;
}

const blobUrls = new Map<string, string>();
const listeners = new Set<() => void>();
let preferences: Preferences = readPreferences();
let soundtrack: Playing | null = null;
let blocked: (() => void) | null = null;

function readPreferences(): Preferences {
  try {
    return storedPreferences.parse(JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? "{}"));
  } catch {
    return storedPreferences.parse({});
  }
}

function gain(volume: number) {
  return preferences.muted ? 0 : volume * preferences.volume;
}

async function sourceOf(item: AudioLibraryItem): Promise<string | null> {
  if (item.url) {
    return item.url;
  }
  if (!item.blobId) {
    return null;
  }
  const cached = blobUrls.get(item.blobId);
  if (cached) {
    return cached;
  }
  const blob = await loadAudio(item.blobId);
  if (!blob) {
    return null;
  }
  const url = URL.createObjectURL(blob);
  blobUrls.set(item.blobId, url);
  return url;
}

function fade(element: HTMLAudioElement, to: number, onDone?: () => void) {
  const from = element.volume;
  const steps = Math.max(1, FADE_MS / FADE_STEP_MS);
  let step = 0;
  const timer = setInterval(() => {
    step += 1;
    element.volume = Math.min(1, Math.max(0, from + ((to - from) * step) / steps));
    if (step >= steps) {
      clearInterval(timer);
      onDone?.();
    }
  }, FADE_STEP_MS);
}

function start(element: HTMLAudioElement) {
  element.play().catch(() => {
    const retry = () => {
      window.removeEventListener("pointerdown", retry);
      blocked = null;
      void element.play().catch(() => undefined);
    };
    if (blocked) {
      window.removeEventListener("pointerdown", blocked);
    }
    blocked = retry;
    window.addEventListener("pointerdown", retry, { once: true });
  });
}

export async function playSoundtrack(item: AudioLibraryItem | null, volume: number) {
  const key = item ? `${item.id}:${item.url ?? item.blobId}` : "";
  if (soundtrack?.key === key) {
    soundtrack.volume = volume;
    soundtrack.element.volume = gain(volume * (item?.volume ?? 1));
    return;
  }
  const previous = soundtrack;
  soundtrack = null;
  if (previous) {
    fade(previous.element, 0, () => previous.element.pause());
  }
  const source = item && (await sourceOf(item));
  if (!item || !source) {
    return;
  }
  const element = new Audio(source);
  element.loop = item.loop;
  element.volume = 0;
  soundtrack = { key, element, volume: volume * item.volume };
  start(element);
  fade(element, gain(volume * item.volume));
}

export async function playEffect(item: AudioLibraryItem) {
  const source = await sourceOf(item);
  if (source) {
    const element = new Audio(source);
    element.volume = gain(item.volume);
    start(element);
  }
}

export function stopSoundtrack() {
  void playSoundtrack(null, 0);
}

function applyPreferences(next: Preferences) {
  preferences = next;
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
  } catch {
    return;
  } finally {
    if (soundtrack) {
      soundtrack.element.volume = gain(soundtrack.volume);
    }
    listeners.forEach((listener) => listener());
  }
}

export function setMasterVolume(volume: number) {
  applyPreferences({ ...preferences, volume });
}

export function setMuted(muted: boolean) {
  applyPreferences({ ...preferences, muted });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAudioPreferences(): Preferences {
  return useSyncExternalStore(subscribe, () => preferences);
}

export function useSoundtrack(scene: TabletopScene, library: AudioLibraryItem[]) {
  const { trackId, volume } = scene.audio;
  const item = library.find((entry) => entry.id === trackId) ?? null;
  useEffect(() => {
    void playSoundtrack(item, volume);
  }, [item, volume]);
  useEffect(() => stopSoundtrack, []);
}
