import { knownAssetsSchema, syncMemorySchema } from "./schema";
import type { SyncMemory } from "@/types/cloud";

const syncKey = (tabletopId: string) => `dicenode-sync:${tabletopId}`;
const assetsKey = (userId: string) => `dicenode-assets:${userId}`;

function read(key: string): unknown {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? null : JSON.parse(stored);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

export function readSyncMemory(tabletopId: string): SyncMemory | null {
  return syncMemorySchema.safeParse(read(syncKey(tabletopId))).data ?? null;
}

export function writeSyncMemory(tabletopId: string, memory: SyncMemory) {
  write(syncKey(tabletopId), memory);
}

export function readKnownAssets(userId: string): Map<string, string> {
  return new Map(Object.entries(knownAssetsSchema.safeParse(read(assetsKey(userId))).data ?? {}));
}

export function writeKnownAssets(userId: string, known: Map<string, string>) {
  write(assetsKey(userId), Object.fromEntries(known));
}
