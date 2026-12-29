import { useEffect } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import { forgetUnusedAudio } from "@/utils/tabletop/editor/persistence";

const LAST_CLEANUP_KEY = "dicenode-sound-cleanup";
const DAY_MS = 24 * 60 * 60 * 1_000;
const AFTER_OPENING_MS = 15_000;

export function useUnusedSoundCleanup() {
  useEffect(() => {
    if (Date.now() - (readStored(LAST_CLEANUP_KEY, z.number()) ?? 0) < DAY_MS) {
      return;
    }
    const timer = setTimeout(() => {
      forgetUnusedAudio()
        .then(() => writeStored(LAST_CLEANUP_KEY, Date.now()))
        .catch(() => undefined);
    }, AFTER_OPENING_MS);
    return () => clearTimeout(timer);
  }, []);
}
