import { useEffect, useState, useSyncExternalStore } from "react";
import type { DocumentChangeListener, LoadedTabletop, StoredTabletop } from "@/types/editor";
import type { TabletopDocument } from "@/types/tabletop";
import {
  normalizeTabletopDocument,
  migrateToV3,
  needsMigration,
} from "@/utils/tabletop/model/schema";
import { assetOfImage } from "@/utils/cloud/assets";
import {
  clearJournal,
  keepPreV3Copy,
  loadStoredTabletop,
  readJournal,
  resolveImages,
  saveTabletop,
  writeJournal,
} from "@/utils/tabletop/editor/persistence";
import { createSaveQueue, fullChangeSet } from "@/utils/tabletop/editor/saveQueue";
import { createEditorStore } from "@/utils/tabletop/editor/store";

export async function readLocalTabletop(scope: string): Promise<StoredTabletop> {
  const journal = readJournal(scope);
  try {
    const raw = journal ? await resolveImages(journal) : await loadStoredTabletop(scope);
    const converted = raw !== null && needsMigration(raw);
    if (converted) {
      await keepPreV3Copy(scope, raw);
    }
    return {
      document: raw === null ? null : normalizeTabletopDocument(migrateToV3(raw, assetOfImage)),
      unsaved: journal !== null || converted,
      storage: "available",
      converted,
    };
  } catch {
    return {
      document: journal ? normalizeTabletopDocument(migrateToV3(journal, assetOfImage)) : null,
      unsaved: true,
      storage: "unavailable",
      converted: journal !== null && needsMigration(journal),
    };
  }
}

export async function loadLocalTabletop(
  scope: string,
  createDocument: () => TabletopDocument,
): Promise<LoadedTabletop> {
  const local = await readLocalTabletop(scope);
  return {
    document: local.document ?? createDocument(),
    unsaved: local.unsaved || local.document === null,
    storage: local.storage,
    converted: local.converted,
  };
}

function startSession(scope: string, loaded: LoadedTabletop, onChange?: DocumentChangeListener) {
  const queue = createSaveQueue(
    (document, changes) => saveTabletop(scope, document, changes),
    loaded.document,
    loaded.unsaved ? fullChangeSet(loaded.document) : null,
    loaded.storage === "available" ? "ok" : "unavailable",
    () => clearJournal(scope),
  );
  return {
    queue,
    store: createEditorStore(loaded.document, (before, after, command, origin) => {
      queue.record(before, after, command);
      onChange?.(before, after, command, origin);
    }),
  };
}

export function useTabletopSession(
  scope: string,
  loaded: LoadedTabletop,
  onChange?: DocumentChangeListener,
) {
  const [session] = useState(() => startSession(scope, loaded, onChange));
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
