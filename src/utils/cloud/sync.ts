import { ApiError } from "@/api/http";
import type { CloudSyncOptions, Opening, OpeningFacts, SyncState, SyncStatus } from "@/types/cloud";

const SYNC_INTERVAL_MS = 60_000;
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
  resolveConflict,
}: CloudSyncOptions<T>) {
  let state: SyncState = { revision, dirty };
  let latest = document;
  let status: SyncStatus = conflict ? "conflict" : dirty ? "pending" : "synced";
  let generation = 0;
  let attempts = 0;
  let keepVersion = false;
  let leading = true;
  let stopped = false;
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
    if (stopped) {
      return;
    }
    timer = setTimeout(() => void sync(), delay);
  };

  async function retryOverPeer(sentRevision: number) {
    const base = resolveConflict ? await resolveConflict().catch(() => null) : null;
    if (base === null || base === sentRevision) {
      return false;
    }
    save({ revision: base, dirty: true });
    setStatus("pending");
    schedule(0);
    return true;
  }

  async function run() {
    const sent = generation;
    const sentRevision = state.revision;
    setStatus("syncing");
    try {
      const saved = await send(sentRevision, latest, keepVersion);
      attempts = 0;
      keepVersion = false;
      const clean = generation === sent;
      save({ revision: saved, dirty: !clean });
      setStatus(clean ? "synced" : "pending");
      if (!clean) {
        schedule(interval);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        if (!(await retryOverPeer(sentRevision))) {
          setStatus("conflict");
        }
        return;
      }
      setStatus("failed");
      schedule(retryDelay(attempts));
      attempts += 1;
    }
  }

  function sync(): Promise<void> {
    stopped = false;
    clearTimeout(timer);
    timer = undefined;
    if (!leading || status === "conflict" || !state.dirty) {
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
      stopped = false;
      latest = next;
      generation += 1;
      if (!state.dirty) {
        save({ ...state, dirty: true });
      }
      if (status === "synced") {
        setStatus("pending");
      }
      if (leading && timer === undefined && running === null && status !== "conflict") {
        schedule(interval);
      }
    },
    setLeading(next: boolean) {
      leading = next;
      if (!leading) {
        clearTimeout(timer);
        timer = undefined;
      } else if (state.dirty && timer === undefined && status !== "conflict") {
        schedule(interval);
      }
    },
    adopt(revision: number, clean: boolean) {
      save({ revision: Math.max(state.revision, revision), dirty: clean ? false : state.dirty });
      if (clean && status !== "conflict") {
        setStatus("synced");
      }
    },
    settle(next: SyncState, replacing = false) {
      clearTimeout(timer);
      timer = undefined;
      attempts = 0;
      keepVersion = replacing;
      save(next);
      setStatus(next.dirty ? "pending" : "synced");
      if (next.dirty) {
        void sync();
      }
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      timer = undefined;
    },
  };
}
