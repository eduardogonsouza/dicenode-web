import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import type { AudioLibraryItem, TabletopScene } from "@/types/tabletop";
import { loadAudio } from "./persistence";

const PREFERENCES_KEY = "dicenode-audio";
const FADE_MS = 1_200;
const FADE_STEP_MS = 50;
const UNLOCK_EVENTS = ["pointerdown", "pointerup", "keydown"] as const;

const storedPreferences = z
  .object({ volume: z.number().min(0).max(1).catch(0.8), muted: z.boolean().catch(false) })
  .catch({ volume: 0.8, muted: false });

type Preferences = z.output<typeof storedPreferences>;

interface Channel {
  element: HTMLAudioElement;
  gain: AudioParam | null;
  release: () => void;
  timer?: ReturnType<typeof setInterval>;
}

interface Playing {
  id: string;
  key: string;
  channel: Channel;
  volume: number;
}

interface Source {
  url: string;
  sameOrigin: boolean;
}

const blobUrls = new Map<string, string>();
const listeners = new Set<() => void>();
const failureListeners = new Set<(name: string) => void>();
let preferences: Preferences = readPreferences();
let soundtrack: Playing | null = null;
let wanted: { key: string; level: number } | null = null;
let blocked: HTMLAudioElement | null = null;
let context: AudioContext | null = null;

function readPreferences(): Preferences {
  return readStored(PREFERENCES_KEY, storedPreferences) ?? storedPreferences.parse({});
}

function gain(volume: number) {
  return preferences.muted ? 0 : volume * preferences.volume;
}

async function sourceOf(item: AudioLibraryItem): Promise<Source | null> {
  if (item.url) {
    return { url: item.url, sameOrigin: false };
  }
  if (!item.blobId) {
    return null;
  }
  const cached = blobUrls.get(item.blobId);
  if (cached) {
    return { url: cached, sameOrigin: true };
  }
  const blob = await loadAudio(item.blobId);
  if (!blob) {
    return null;
  }
  const url = URL.createObjectURL(blob);
  blobUrls.set(item.blobId, url);
  return { url, sameOrigin: true };
}

function openChannel(source: Source): Channel {
  const element = new Audio(source.url);
  if (!source.sameOrigin) {
    return { element, gain: null, release: () => undefined };
  }
  context ??= new AudioContext();
  const node = context.createGain();
  const input = context.createMediaElementSource(element);
  input.connect(node).connect(context.destination);
  return { element, gain: node.gain, release: () => input.disconnect() };
}

function setLevel(channel: Channel, level: number, fadeMs = 0, onDone?: () => void) {
  clearInterval(channel.timer);
  if (channel.gain && context) {
    const now = context.currentTime;
    channel.gain.cancelScheduledValues(now);
    channel.gain.setValueAtTime(channel.gain.value, now);
    channel.gain.linearRampToValueAtTime(level, now + fadeMs / 1_000);
    if (onDone) {
      setTimeout(onDone, fadeMs);
    }
    return;
  }
  const { element } = channel;
  if (fadeMs <= 0) {
    element.volume = level;
    onDone?.();
    return;
  }
  const from = element.volume;
  const steps = Math.max(1, Math.round(fadeMs / FADE_STEP_MS));
  let step = 0;
  channel.timer = setInterval(() => {
    step += 1;
    element.volume = Math.min(1, Math.max(0, from + ((level - from) * step) / steps));
    if (step >= steps) {
      clearInterval(channel.timer);
      onDone?.();
    }
  }, FADE_STEP_MS);
}

function resumeOutput() {
  void context?.resume().catch(() => undefined);
}

function setBlocked(element: HTMLAudioElement | null) {
  blocked = element;
  UNLOCK_EVENTS.forEach((event) =>
    element
      ? window.addEventListener(event, unlock, true)
      : window.removeEventListener(event, unlock, true),
  );
  listeners.forEach((listener) => listener());
}

function unlock() {
  const element = blocked;
  if (!element) {
    return;
  }
  resumeOutput();
  element.play().then(
    () => {
      if (blocked === element) {
        setBlocked(null);
      }
    },
    () => undefined,
  );
}

function start(element: HTMLAudioElement, name: string) {
  resumeOutput();
  element.play().catch((error: unknown) => {
    const reason = error instanceof DOMException ? error.name : "";
    if (reason === "NotAllowedError") {
      setBlocked(element);
    } else if (reason !== "AbortError") {
      failureListeners.forEach((listener) => listener(name));
    }
  });
}

function stop(channel: Channel) {
  channel.element.pause();
  channel.release();
  if (blocked === channel.element) {
    setBlocked(null);
  }
}

export function onAudioFailure(listener: (name: string) => void) {
  failureListeners.add(listener);
  return () => {
    failureListeners.delete(listener);
  };
}

export function useAudioBlocked(): boolean {
  return useSyncExternalStore(subscribe, () => blocked !== null);
}

export function soundtrackPosition(id: string) {
  if (soundtrack?.id !== id) return undefined;
  const { element } = soundtrack.channel;
  return element.paused && !element.ended ? undefined : element.currentTime;
}

async function playSoundtrack(item: AudioLibraryItem | null, volume: number) {
  const key = item ? `${item.id}:${item.url ?? item.blobId}` : "";
  const level = volume * (item?.volume ?? 1);
  if (wanted?.key === key) {
    wanted.level = level;
    if (soundtrack) {
      soundtrack.volume = level;
      setLevel(soundtrack.channel, gain(level));
    }
    return;
  }
  const request = { key, level };
  wanted = request;
  const previous = soundtrack;
  soundtrack = null;
  if (previous) {
    setLevel(previous.channel, 0, FADE_MS, () => stop(previous.channel));
  }
  const source = item && (await sourceOf(item).catch(() => null));
  if (wanted !== request) {
    return;
  }
  if (!item || !source) {
    wanted = null;
    return;
  }
  const channel = openChannel(source);
  channel.element.loop = item.loop;
  setLevel(channel, 0);
  soundtrack = { id: item.id, key, channel, volume: request.level };
  start(channel.element, item.name);
  setLevel(channel, gain(soundtrack.volume), FADE_MS);
}

export async function playEffect(item: AudioLibraryItem) {
  const source = await sourceOf(item);
  if (source) {
    const channel = openChannel(source);
    channel.element.addEventListener("ended", channel.release, { once: true });
    setLevel(channel, gain(item.volume));
    start(channel.element, item.name);
  }
}

function stopSoundtrack() {
  void playSoundtrack(null, 0);
}

function applyPreferences(next: Preferences) {
  preferences = next;
  writeStored(PREFERENCES_KEY, next);
  if (soundtrack) {
    setLevel(soundtrack.channel, gain(soundtrack.volume));
  }
  listeners.forEach((listener) => listener());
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

export function usePlayback(item: AudioLibraryItem | null, volume: number) {
  useEffect(() => {
    void playSoundtrack(item, volume);
  }, [item, volume]);
  useEffect(() => stopSoundtrack, []);
}

export function useSoundtrack(scene: TabletopScene, library: AudioLibraryItem[], playing = true) {
  const { trackId, volume } = scene.audio;
  const track = playing ? library.find((entry) => entry.id === trackId) : undefined;
  usePlayback(track ?? null, volume);
}
