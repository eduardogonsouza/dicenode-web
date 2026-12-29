import { useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";

const PREFERENCES_KEY = "dicenode-audio";

const storedPreferences = z
  .object({ volume: z.number().min(0).max(1).catch(0.8), muted: z.boolean().catch(false) })
  .catch({ volume: 0.8, muted: false });

type SoundPreferences = z.output<typeof storedPreferences>;

const listeners = new Set<() => void>();
let preferences: SoundPreferences =
  readStored(PREFERENCES_KEY, storedPreferences) ?? storedPreferences.parse({});

export function setSoundPreferences(patch: Partial<SoundPreferences>) {
  preferences = { ...preferences, ...patch };
  writeStored(PREFERENCES_KEY, preferences);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSoundPreferences(): SoundPreferences {
  return useSyncExternalStore(subscribe, () => preferences);
}
