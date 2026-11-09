import type { z } from "zod";
import type * as schema from "@/features/cloud/schema";
import type { LoadedTabletop } from "./editor";

export type CloudTabletop = z.output<typeof schema.cloudTabletopSchema>;
export type SyncMemory = z.output<typeof schema.syncMemorySchema>;

export type SyncStatus = "synced" | "pending" | "syncing" | "failed" | "conflict";

export type Opening = "server" | "local" | "conflict" | "blank";

export interface OpeningFacts {
  userId: string;
  memory: SyncMemory | null;
  hasLocal: boolean;
  serverRevision: number;
  serverHasSnapshot: boolean;
}

export interface SyncState {
  revision: number;
  dirty: boolean;
}

export interface CloudSyncOptions<T> extends SyncState {
  document: T;
  send: (revision: number, document: T) => Promise<number>;
  persist: (state: SyncState) => void;
  conflict?: boolean;
  interval?: number;
}

export interface LoadedCloudTabletop {
  tabletopId: string;
  name: string;
  campaignId: string | null;
  userId: string;
  loaded: LoadedTabletop;
  revision: number;
  dirty: boolean;
  conflict: boolean;
  offline: boolean;
}
