import { useEffect, useState, useSyncExternalStore } from "react";
import type { LoadedTabletop } from "@/types/editor";
import type { TabletopDocument } from "@/types/tabletop";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import {
  clearJournal,
  loadTabletop,
  readJournal,
  resolveImages,
  saveTabletop,
  writeJournal,
} from "./persistence";
import { createSaveQueue, fullChangeSet } from "./saveQueue";
import { createEditorStore } from "./store";

export async function loadLocalTabletop(
  scope: string,
  createDocument: () => TabletopDocument,
): Promise<LoadedTabletop> {
  const journal = readJournal(scope);
  try {
    const stored = journal
      ? normalizeTabletopDocument(await resolveImages(journal))
      : await loadTabletop(scope);
    return {
      document: stored ?? createDocument(),
      unsaved: journal !== null || stored === null,
      storage: "available",
    };
  } catch {
    return {
      document: journal ? normalizeTabletopDocument(journal) : createDocument(),
      unsaved: true,
      storage: "unavailable",
    };
  }
}

function startSession(scope: string, loaded: LoadedTabletop) {
  const queue = createSaveQueue(
    (document, changes) => saveTabletop(scope, document, changes),
    loaded.document,
    loaded.unsaved ? fullChangeSet(loaded.document) : null,
    loaded.storage === "available" ? "ok" : "unavailable",
    () => clearJournal(scope),
  );
  return { queue, store: createEditorStore(loaded.document, queue.record) };
}

export function useTabletopSession(scope: string, loaded: LoadedTabletop) {
  const [session] = useState(() => startSession(scope, loaded));
  const { queue, store } = session;

  useEffect(() => {
    const flush = () => {
      const unsaved = queue.unsavedDocument();
      if (unsaved) {
        writeJournal(scope, unsaved);
      }
      void queue.flush();
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };
    document.addEventListener("visibilitychange", flushWhenHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", flushWhenHidden);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [queue, scope]);

  const saveStatus = useSyncExternalStore(queue.subscribe, queue.getStatus);
  return { store, saveStatus };
}
