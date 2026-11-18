import { readStored, writeStored } from "@/utils/storage";
import type { SyncMemory } from "@/types/cloud";
import { syncMemorySchema } from "@/utils/cloud/schema";

const syncKey = (tabletopId: string) => `dicenode-sync:${tabletopId}`;

export function readSyncMemory(tabletopId: string): SyncMemory | null {
  return readStored(syncKey(tabletopId), syncMemorySchema);
}

export function writeSyncMemory(tabletopId: string, memory: SyncMemory) {
  writeStored(syncKey(tabletopId), memory);
}
