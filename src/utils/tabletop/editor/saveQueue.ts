import {
  diffTabletopChangeSet,
  emptyTabletopChangeSet,
  mergeTabletopChangeSets,
} from "@/utils/tabletop/model/changes";
import type { SaveStatus } from "@/types/editor";
import type {
  ReversibleDocumentCommand,
  TabletopChangeSet,
  TabletopDocument,
} from "@/types/tabletop";

export const SAVE_INTERVAL_MS = 20_000;

type WriteTabletop = (document: TabletopDocument, changes: TabletopChangeSet) => Promise<void>;

export function fullChangeSet(document: TabletopDocument): TabletopChangeSet {
  return {
    changedSceneIds: document.scenes.map((scene) => scene.id),
    removedSceneIds: [],
    librariesChanged: true,
  };
}

export function createSaveQueue(
  write: WriteTabletop,
  document: TabletopDocument,
  pending: TabletopChangeSet | null,
  initialStatus: SaveStatus = "ok",
  onCaughtUp: () => void = () => undefined,
) {
  let latest = document;
  let unsaved = pending;
  let writing = false;
  let status = initialStatus;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve();
  const listeners = new Set<() => void>();

  const setStatus = (next: SaveStatus) => {
    if (status !== next) {
      status = next;
      listeners.forEach((listener) => listener());
    }
  };

  const schedule = () => {
    timer ??= setTimeout(() => void flush(), SAVE_INTERVAL_MS);
  };

  const writePending = async () => {
    if (!unsaved || status === "unavailable") {
      return;
    }
    const changes = unsaved;
    const snapshot = latest;
    unsaved = null;
    writing = true;
    try {
      await write(snapshot, changes);
      writing = false;
      setStatus("ok");
      if (!unsaved) {
        onCaughtUp();
      }
    } catch {
      writing = false;
      unsaved = mergeTabletopChangeSets(changes, unsaved ?? emptyTabletopChangeSet());
      setStatus("failed");
      schedule();
    }
  };

  function flush(): Promise<void> {
    clearTimeout(timer);
    timer = undefined;
    queue = queue.then(writePending);
    return queue;
  }

  return {
    flush,
    getStatus: () => status,
    unsavedDocument: () => ((unsaved || writing) && status !== "unavailable" ? latest : null),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    record(
      before: TabletopDocument,
      after: TabletopDocument,
      command: ReversibleDocumentCommand | null,
    ) {
      if (status === "unavailable") {
        return;
      }
      latest = after;
      unsaved = mergeTabletopChangeSets(unsaved, diffTabletopChangeSet(before, after));
      if (command?.kind === "structural") {
        void flush();
      } else {
        schedule();
      }
    },
  };
}
