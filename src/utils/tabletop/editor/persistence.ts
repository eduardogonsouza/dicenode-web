import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { z } from "zod";
import { createId } from "@/utils/id";
import { readStored, removeStored, storedTexts, writeStored } from "@/utils/storage";
import { audioFate } from "./audioFate";
import type { TabletopChangeSet, TabletopDocument } from "@/types/tabletop";
import { collectImages, collectPlaceholders, dehydrate, hydrate, imageKey } from "./images";

const DATABASE_NAME = "dicenode";
const DATABASE_VERSION = 2;
const TABLETOPS = "tabletops";
const SCENES = "scenes";
const LIBRARIES = "libraries";
const IMAGES = "images";
const AUDIO = "audio";
const UNSAVED_IMAGE = "unsaved";

const tabletopRow = z.object({
  document: z.record(z.string(), z.unknown()).catch({}),
  sceneOrder: z.array(z.string()).catch([]),
});
const sceneRow = z.object({ id: z.string(), scene: z.unknown() });
const librariesRow = z.object({ libraries: z.record(z.string(), z.unknown()).catch({}) });
const imageRow = z.object({ key: z.string(), dataUrl: z.string() });
const audioRow = z.object({
  id: z.string(),
  blob: z.instanceof(Blob),
  cachedAt: z.number().optional(),
  orphanedAt: z.number().optional(),
});

interface DiceNodeDatabase extends DBSchema {
  tabletops: { key: string; value: unknown };
  scenes: { key: [string, string]; value: unknown };
  libraries: { key: string; value: unknown };
  images: { key: string; value: unknown };
  audio: { key: string; value: unknown };
}

const keyByImage = new Map<string, string>();
const storedKeys = new Set<string>();

let connection: Promise<IDBPDatabase<DiceNodeDatabase>> | null = null;

function openDatabase() {
  connection ??= openDB<DiceNodeDatabase>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        database.createObjectStore(TABLETOPS, { keyPath: "scope" });
        database.createObjectStore(SCENES, { keyPath: ["scope", "id"] });
        database.createObjectStore(LIBRARIES, { keyPath: "scope" });
      }
      if (oldVersion < 2) {
        database.createObjectStore(IMAGES, { keyPath: "key" });
        database.createObjectStore(AUDIO, { keyPath: "id" });
      }
    },
    blocking(_current, _blocked, event) {
      connection = null;
      (event.target as IDBDatabase).close();
    },
    terminated() {
      connection = null;
    },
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

async function readImages(
  database: IDBPDatabase<DiceNodeDatabase>,
  keys: string[],
): Promise<Map<string, string>> {
  if (keys.length === 0) {
    return new Map();
  }
  const store = database.transaction(IMAGES).store;
  const rows = await Promise.all(keys.map((key) => store.get(key)));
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

export async function keepPreV3Copy(scope: string, raw: unknown): Promise<void> {
  const database = await openDatabase();
  const key = `${scope}:pre-v3`;
  if (await database.get(TABLETOPS, key)) {
    return;
  }
  await database.put(TABLETOPS, { scope: key, document: raw, sceneOrder: [] });
}

export async function loadStoredTabletop(scope: string): Promise<unknown> {
  const database = await openDatabase();
  const transaction = database.transaction([TABLETOPS, SCENES, LIBRARIES]);
  const [meta, scenes, libraries] = await Promise.all([
    transaction.objectStore(TABLETOPS).get(scope),
    transaction.objectStore(SCENES).getAll(scopeRange(scope)),
    transaction.objectStore(LIBRARIES).get(scope),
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
  return resolveImages(stored);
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
  const sceneStore = transaction.objectStore(SCENES);
  await Promise.all([
    ...fresh.map((image) => imageStore.put(image)),
    transaction.objectStore(TABLETOPS).put(stored.meta),
    ...stored.scenes.map((scene) => sceneStore.put(scene)),
    ...changes.removedSceneIds.map((sceneId) => sceneStore.delete([scope, sceneId])),
    stored.libraries && transaction.objectStore(LIBRARIES).put(stored.libraries),
    transaction.done,
  ]);
  fresh.forEach((image) => remember(image.key, image.dataUrl));
}

async function audioIdOf(blob: Blob): Promise<string> {
  if (!window.isSecureContext) {
    return createId("audio");
  }
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"));
  return `audio-${hex.join("")}`;
}

export async function storeAudio(blob: Blob): Promise<string> {
  const id = await audioIdOf(blob);
  await (await openDatabase()).put(AUDIO, { id, blob });
  return id;
}

export async function restoreAudioFile(id: string, blob: Blob): Promise<void> {
  await (await openDatabase()).put(AUDIO, { id, blob });
}

export async function cacheAudio(id: string, blob: Blob): Promise<void> {
  const database = await openDatabase();
  if (!(await database.getKey(AUDIO, id))) {
    await database.put(AUDIO, { id, blob, cachedAt: Date.now() });
  }
}

function mentionedAudio(text: string): string[] {
  return Array.from(text.matchAll(/"blobId":"([^"]+)"/g), ([, id = ""]) => id);
}

export async function forgetUnusedAudio(now = Date.now()): Promise<void> {
  const database = await openDatabase();
  const rows = await Promise.all([database.getAll(LIBRARIES), database.getAll(TABLETOPS)]);
  const used = new Set(
    [...rows.flat().map((row) => JSON.stringify(row)), ...storedTexts(journalKey(""))].flatMap(
      mentionedAudio,
    ),
  );
  const transaction = database.transaction(AUDIO, "readwrite");
  for (let cursor = await transaction.store.openCursor(); cursor;) {
    const row = audioRow.safeParse(cursor.value).data;
    const next = row && audioFate(row, used.has(row.id), now);
    if (next === "delete") {
      await cursor.delete();
    } else if (next) {
      await cursor.update(next);
    }
    cursor = await cursor.continue();
  }
  await transaction.done;
}

export async function loadAudio(id: string): Promise<Blob | null> {
  const row = await (await openDatabase()).get(AUDIO, id);
  return audioRow.safeParse(row).data?.blob ?? null;
}

function journalKey(scope: string) {
  return `dicenode-journal:${scope}`;
}

export function writeJournal(scope: string, document: TabletopDocument): boolean {
  const complete = dehydrate(document, (dataUrl) => {
    const key = keyByImage.get(dataUrl);
    return key && storedKeys.has(key) ? key : undefined;
  });
  return (
    writeStored(journalKey(scope), complete) ||
    writeStored(
      journalKey(scope),
      dehydrate(document, (dataUrl) => keyByImage.get(dataUrl) ?? UNSAVED_IMAGE),
    )
  );
}

export function readJournal(scope: string): unknown {
  return readStored(journalKey(scope), z.unknown());
}

export function clearJournal(scope: string): void {
  removeStored(journalKey(scope));
}
