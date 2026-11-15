import { readStored, writeStored } from "@/utils/storage";
import type { SyncMemory } from "@/types/cloud";
import { knownAssetsSchema, syncMemorySchema } from "@/utils/cloud/schema";

const syncKey = (tabletopId: string) => `dicenode-sync:${tabletopId}`;
const assetsKey = (userId: string) => `dicenode-assets:${userId}`;

export function readSyncMemory(tabletopId: string): SyncMemory | null {
  return readStored(syncKey(tabletopId), syncMemorySchema);
}

export function writeSyncMemory(tabletopId: string, memory: SyncMemory) {
  writeStored(syncKey(tabletopId), memory);
}

export function readKnownAssets(userId: string): Map<string, string> {
  return new Map(Object.entries(readStored(assetsKey(userId), knownAssetsSchema) ?? {}));
}

export function writeKnownAssets(userId: string, known: Map<string, string>) {
  writeStored(assetsKey(userId), Object.fromEntries(known));
}
