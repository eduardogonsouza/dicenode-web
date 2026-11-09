import { z } from "zod";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import type { TabletopChangeSet, TabletopDocument } from "@/types/tabletop";

const DATABASE_NAME = "dicenode";
const DATABASE_VERSION = 1;
const TABLETOPS = "tabletops";
const SCENES = "scenes";
const LIBRARIES = "libraries";

const tabletopRow = z.object({
  document: z.record(z.string(), z.unknown()).catch({}),
  sceneOrder: z.array(z.string()).catch([]),
});
const sceneRow = z.object({ id: z.string(), scene: z.unknown() });
const librariesRow = z.object({ libraries: z.record(z.string(), z.unknown()).catch({}) });

let connection: Promise<IDBDatabase> | null = null;

function settle<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function complete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function openDatabase(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      database.createObjectStore(TABLETOPS, { keyPath: "scope" });
      database.createObjectStore(SCENES, { keyPath: ["scope", "id"] });
      database.createObjectStore(LIBRARIES, { keyPath: "scope" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    connection = null;
    throw error;
  });
  return connection;
}

function scopeRange(scope: string) {
  return IDBKeyRange.bound([scope], [scope, []]);
}

export async function loadTabletop(scope: string): Promise<TabletopDocument | null> {
  const database = await openDatabase();
  const transaction = database.transaction([TABLETOPS, SCENES, LIBRARIES], "readonly");
  const [meta, scenes, libraries] = await Promise.all([
    settle(transaction.objectStore(TABLETOPS).get(scope)),
    settle(transaction.objectStore(SCENES).getAll(scopeRange(scope))),
    settle(transaction.objectStore(LIBRARIES).get(scope)),
  ]);
  const row = tabletopRow.safeParse(meta);
  if (!row.success) {
    return null;
  }
  const scenesById = new Map(
    scenes.flatMap((entry) => {
      const parsed = sceneRow.safeParse(entry);
      return parsed.success ? [[parsed.data.id, parsed.data.scene] as const] : [];
    }),
  );
  return normalizeTabletopDocument({
    ...row.data.document,
    ...librariesRow.safeParse(libraries).data?.libraries,
    scenes: row.data.sceneOrder.flatMap((sceneId) =>
      scenesById.has(sceneId) ? [scenesById.get(sceneId)] : [],
    ),
  });
}

export async function saveTabletop(
  scope: string,
  document: TabletopDocument,
  changes: TabletopChangeSet,
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction([TABLETOPS, SCENES, LIBRARIES], "readwrite");
  const { scenes, tokenLibrary, objectLibrary, audioLibrary, ...rest } = document;
  transaction
    .objectStore(TABLETOPS)
    .put({ scope, document: rest, sceneOrder: scenes.map((scene) => scene.id) });
  const sceneStore = transaction.objectStore(SCENES);
  const changed = new Set(changes.changedSceneIds);
  for (const scene of scenes) {
    if (changed.has(scene.id)) {
      sceneStore.put({ scope, id: scene.id, scene });
    }
  }
  for (const sceneId of changes.removedSceneIds) {
    sceneStore.delete([scope, sceneId]);
  }
  if (changes.librariesChanged) {
    transaction
      .objectStore(LIBRARIES)
      .put({ scope, libraries: { tokenLibrary, objectLibrary, audioLibrary } });
  }
  await complete(transaction);
}

function journalKey(scope: string) {
  return `dicenode-journal:${scope}`;
}

export function writeJournal(scope: string, document: TabletopDocument): void {
  try {
    localStorage.setItem(journalKey(scope), JSON.stringify(document));
  } catch {
    return;
  }
}

export function readJournal(scope: string): TabletopDocument | null {
  try {
    const stored = localStorage.getItem(journalKey(scope));
    return stored === null ? null : normalizeTabletopDocument(JSON.parse(stored));
  } catch {
    return null;
  }
}

export function clearJournal(scope: string): void {
  try {
    localStorage.removeItem(journalKey(scope));
  } catch {
    return;
  }
}
