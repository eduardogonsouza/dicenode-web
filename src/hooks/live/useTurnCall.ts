import { useEffect, useEffectEvent, useState } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";

const STORAGE_KEY = "dicenode-player-turn-call";
const CHIME_SECONDS = 0.35;
const CHIME_HZ = 660;
const CHIME_LEVEL = 0.25;
const VIBRATION_MS = 200;

async function chime(volume: number) {
  const context = new AudioContext();
  try {
    await context.resume();
    const tone = context.createOscillator();
    const level = context.createGain();
    tone.frequency.value = CHIME_HZ;
    level.gain.setValueAtTime(CHIME_LEVEL * volume, context.currentTime);
    level.gain.linearRampToValueAtTime(0, context.currentTime + CHIME_SECONDS);
    tone.connect(level).connect(context.destination);
    tone.start();
    tone.stop(context.currentTime + CHIME_SECONDS);
    await new Promise((resolve) => {
      tone.onended = resolve;
    });
  } finally {
    await context.close();
  }
}

export function useTurnCall(turn: string | null, volume: number) {
  const [enabled, setEnabled] = useState(() => readStored(STORAGE_KEY, z.boolean()) ?? true);

  const call = useEffectEvent(() => {
    if (!enabled) {
      return;
    }
    navigator.vibrate?.(VIBRATION_MS);
    if (volume > 0 && navigator.userActivation?.hasBeenActive !== false) {
      void chime(volume).catch(() => undefined);
    }
  });

  useEffect(() => {
    if (turn !== null) {
      call();
    }
  }, [turn]);

  return {
    enabled,
    calling: enabled && turn !== null,
    setEnabled(next: boolean) {
      setEnabled(next);
      writeStored(STORAGE_KEY, next);
    },
  };
}
