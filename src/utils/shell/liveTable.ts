import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, removeStored, writeStored } from "@/utils/storage";

const MARK_KEY = "dicenode-live-table";
const ASK_KEY = "dicenode-live-table-ask";
const BEAT_MS = 5_000;
const MARK_TTL_MS = 15_000;

const markSchema = z.object({ tabletopId: z.string(), at: z.number() });

export type LiveMark = z.output<typeof markSchema>;

const readMark = () => readStored(MARK_KEY, markSchema);

export function markLive(tabletopId: string, now: number) {
  writeStored(MARK_KEY, { tabletopId, at: now });
}

export function clearLive(tabletopId: string) {
  if (readMark()?.tabletopId === tabletopId) removeStored(MARK_KEY);
}

export function isOnAir(mark: LiveMark | null, tabletopId: string | null, now: number) {
  return mark !== null && mark.tabletopId === tabletopId && now - mark.at <= MARK_TTL_MS;
}

export function useLiveMark(tabletopId: string | null) {
  useEffect(() => {
    if (tabletopId === null) return;
    const mark = () => markLive(tabletopId, Date.now());
    const answer = (event: StorageEvent) => {
      if (event.key === ASK_KEY) mark();
    };
    mark();
    const timer = setInterval(mark, BEAT_MS);
    window.addEventListener("storage", answer);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", answer);
      clearLive(tabletopId);
    };
  }, [tabletopId]);
}

function subscribe(notify: () => void) {
  const check = () => {
    if (readMark()) writeStored(ASK_KEY, Date.now());
    notify();
  };
  const timer = setInterval(check, BEAT_MS);
  window.addEventListener("storage", notify);
  return () => {
    clearInterval(timer);
    window.removeEventListener("storage", notify);
  };
}

function currentLiveTable() {
  const mark = readMark();
  return mark && isOnAir(mark, mark.tabletopId, Date.now()) ? mark.tabletopId : null;
}

export function useLiveTable(): string | null {
  return useSyncExternalStore(subscribe, currentLiveTable);
}
