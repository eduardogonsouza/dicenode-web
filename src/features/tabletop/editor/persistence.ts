import { z } from "zod";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import { createId } from "@/lib/id";
import type { TabletopChangeSet, TabletopDocument } from "@/types/tabletop";
import { collectImages, collectPlaceholders, dehydrate, hydrate, imageKey } from "./images";

const DATABASE_NAME = "dicenode";
const DATABASE_VERSION = 2;
const TABLETOPS = "tabletops";
const SCENES = "scenes";
const LIBRARIES = "libraries";
const IMAGES = "images";
const AUDIO = "audio";

const tabletopRow = z.object({
  document: z.record(z.string(), z.unknown()).catch({}),
  sceneOrder: z.array(z.string()).catch([]),
});
const sceneRow = z.object({ id: z.string(), scene: z.unknown() });
const librariesRow = z.object({ libraries: z.record(z.string(), z.unknown()).catch({}) });
const imageRow = z.object({ key: z.string(), dataUrl: z.string() });
const audioRow = z.object({ id: z.string(), blob: z.instanceof(Blob) });

const keyByImage = new Map<string, string>();
const storedKeys = new Set<string>();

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
    request.onupgradeneeded = (event) => {
      const database = request.result;
      if (event.oldVersion < 1) {
        database.createObjectStore(TABLETOPS, { keyPath: "scope" });
        database.createObjectStore(SCENES, { keyPath: ["scope", "id"] });
        database.createObjectStore(LIBRARIES, { keyPath: "scope" });
      }
      if (event.oldVersion < 2) {
        database.createObjectStore(IMAGES, { keyPath: "key" });
        database.createObjectStore(AUDIO, { keyPath: "id" });
      }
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

function remember(key: string, dataUrl: string) {
  keyByImage.set(dataUrl, key);
  storedKeys.add(key);
}

async function readImages(database: IDBDatabase, keys: string[]): Promise<Map<string, string>> {
  if (keys.length === 0) {
    return new Map();
  }
  const store = database.transaction(IMAGES, "readonly").objectStore(IMAGES);
  const rows = await Promise.all(keys.map((key) => settle(store.get(key))));
  const images = new Map<string, string>();
  for (const row of rows) {
    const parsed = imageRow.safeParse(row);
    if (parsed.success) {
      images.set(parsed.data.key, parsed.data.dataUrl);
      remember(parsed.data.key, parsed.data.dataUrl);
    }
  }
  return images;
}

export async function resolveImages(value: unknown): Promise<unknown> {
  const keys = collectPlaceholders(value);
  if (keys.length === 0) {
    return value;
  }
  const images = await readImages(await openDatabase(), keys);
  return hydrate(value, (key) => images.get(key));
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
  const stored = {
    ...row.data.document,
    ...librariesRow.safeParse(libraries).data?.libraries,
    scenes: row.data.sceneOrder.flatMap((sceneId) =>
      scenesById.has(sceneId) ? [scenesById.get(sceneId)] : [],
    ),
  };
  return normalizeTabletopDocument(await resolveImages(stored));
}

async function keyImages(value: unknown): Promise<void> {
  const pending = collectImages(value).filter((dataUrl) => !keyByImage.has(dataUrl));
  const keys = await Promise.all(pending.map(imageKey));
  pending.forEach((dataUrl, index) => {
    const key = keys[index];
    if (key) {
      keyByImage.set(dataUrl, key);
    }
  });
}

export async function saveTabletop(
  scope: string,
  document: TabletopDocument,
  changes: TabletopChangeSet,
): Promise<void> {
  const { scenes, tokenLibrary, objectLibrary, audioLibrary, ...rest } = document;
  const changed = new Set(changes.changedSceneIds);
  const rows = {
    meta: { scope, document: rest, sceneOrder: scenes.map((scene) => scene.id) },
    scenes: scenes
      .filter((scene) => changed.has(scene.id))
      .map((scene) => ({ scope, id: scene.id, scene })),
    libraries: changes.librariesChanged
      ? { scope, libraries: { tokenLibrary, objectLibrary, audioLibrary } }
      : null,
  };
  await keyImages(rows);
  const fresh = collectImages(rows).flatMap((dataUrl) => {
    const key = keyByImage.get(dataUrl);
    return key && !storedKeys.has(key) ? [{ key, dataUrl }] : [];
  });
  const stored = dehydrate(rows, (dataUrl) => keyByImage.get(dataUrl)) as typeof rows;

  const database = await openDatabase();
  const transaction = database.transaction([TABLETOPS, SCENES, LIBRARIES, IMAGES], "readwrite");
  const imageStore = transaction.objectStore(IMAGES);
  fresh.forEach((image) => imageStore.put(image));
  transaction.objectStore(TABLETOPS).put(stored.meta);
  const sceneStore = transaction.objectStore(SCENES);
  stored.scenes.forEach((scene) => sceneStore.put(scene));
  changes.removedSceneIds.forEach((sceneId) => sceneStore.delete([scope, sceneId]));
  if (stored.libraries) {
    transaction.objectStore(LIBRARIES).put(stored.libraries);
  }
  await complete(transaction);
  fresh.forEach((image) => remember(image.key, image.dataUrl));
}

export async function storeAudio(blob: Blob): Promise<string> {
  const database = await openDatabase();
  const transaction = database.transaction(AUDIO, "readwrite");
  const id = createId("audio-blob");
  transaction.objectStore(AUDIO).put({ id, blob });
  await complete(transaction);
  return id;
}

export async function loadAudio(id: string): Promise<Blob | null> {
  const database = await openDatabase();
  const row = await settle(database.transaction(AUDIO, "readonly").objectStore(AUDIO).get(id));
  return audioRow.safeParse(row).data?.blob ?? null;
}

function journalKey(scope: string) {
  return `dicenode-journal:${scope}`;
}

export function writeJournal(scope: string, document: TabletopDocument): void {
  const compact = dehydrate(document, (dataUrl) => {
    const key = keyByImage.get(dataUrl);
    return key && storedKeys.has(key) ? key : undefined;
  });
  try {
    localStorage.setItem(journalKey(scope), JSON.stringify(compact));
  } catch {
    return;
  }
}

export function readJournal(scope: string): unknown {
  try {
    const stored = localStorage.getItem(journalKey(scope));
    return stored === null ? null : JSON.parse(stored);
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
