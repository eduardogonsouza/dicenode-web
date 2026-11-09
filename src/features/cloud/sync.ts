import { ApiError } from "@/lib/api/http";
import type { CloudSyncOptions, Opening, OpeningFacts, SyncState, SyncStatus } from "@/types/cloud";

export const SYNC_INTERVAL_MS = 300_000;
const BASE_RETRY_MS = 1_000;
const MAX_RETRY_MS = 60_000;

export function retryDelay(attempt: number): number {
  return Math.min(BASE_RETRY_MS * 2 ** attempt, MAX_RETRY_MS);
}

export function decideOpening(facts: OpeningFacts): Opening {
  const mine = facts.hasLocal && facts.memory?.userId === facts.userId ? facts.memory : null;
  if (mine?.dirty) {
    return mine.revision === facts.serverRevision ? "local" : "conflict";
  }
  if (mine && mine.revision === facts.serverRevision) {
    return "local";
  }
  if (facts.serverHasSnapshot) {
    return "server";
  }
  return mine ? "local" : "blank";
}

export function createCloudSync<T>({
  revision,
  dirty,
  document,
  send,
  persist,
  conflict = false,
  interval = SYNC_INTERVAL_MS,
}: CloudSyncOptions<T>) {
  let state: SyncState = { revision, dirty };
  let latest = document;
  let status: SyncStatus = conflict ? "conflict" : dirty ? "pending" : "synced";
  let generation = 0;
  let attempts = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const setStatus = (next: SyncStatus) => {
    if (status !== next) {
      status = next;
      listeners.forEach((listener) => listener());
    }
  };

  const save = (next: SyncState) => {
    state = next;
    persist(state);
  };

  const schedule = (delay: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void sync(), delay);
  };

  async function run() {
    const sent = generation;
    setStatus("syncing");
    try {
      const saved = await send(state.revision, latest);
      attempts = 0;
      const clean = generation === sent;
      save({ revision: saved, dirty: !clean });
      setStatus(clean ? "synced" : "pending");
      if (!clean) {
        schedule(interval);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setStatus("conflict");
        return;
      }
      setStatus("failed");
      schedule(retryDelay(attempts));
      attempts += 1;
    }
  }

  function sync(): Promise<void> {
    clearTimeout(timer);
    timer = undefined;
    if (status === "conflict" || !state.dirty) {
      return Promise.resolve();
    }
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  if (status === "pending") {
    schedule(interval);
  }

  return {
    sync,
    getStatus: () => status,
    getRevision: () => state.revision,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    markDirty(next: T) {
      latest = next;
      generation += 1;
      if (!state.dirty) {
        save({ ...state, dirty: true });
      }
      if (status === "synced") {
        setStatus("pending");
      }
      if (timer === undefined && running === null && status !== "conflict") {
        schedule(interval);
      }
    },
    settle(next: SyncState) {
      clearTimeout(timer);
      timer = undefined;
      attempts = 0;
      save(next);
      setStatus(next.dirty ? "pending" : "synced");
      if (next.dirty) {
        void sync();
      }
    },
    stop() {
      clearTimeout(timer);
      timer = undefined;
    },
  };
}
