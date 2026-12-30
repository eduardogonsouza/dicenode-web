import { z } from "zod";
import { createId } from "@/utils/id";
import type { FetchSoundFile } from "@/utils/sound/files";
import { MAX_AUDIO_LIBRARY_ITEMS } from "@/utils/tabletop/model/limits";
import {
  audioLibraryItem,
  normalizeTabletopDocument,
  pruneImages,
} from "@/utils/tabletop/model/schema";
import { findScene } from "@/utils/tabletop/model/document";
import { loadAudio, storeAudio } from "./persistence";
import { toDataUrl } from "./imageFiles";
import type { AudioLibraryItem, TabletopDocument } from "@/types/tabletop";

const MAX_IMPORT_BYTES = 200 * 1024 * 1024;
const SCENE_KIND = "dicenode-scene";
const SOUNDS_KIND = "dicenode-sounds";
const audioFiles = z.record(z.string(), z.string().regex(/^data:audio\/[\w.+-]+;base64,/));

const soundsPack = z.object({
  kind: z.literal(SOUNDS_KIND),
  sounds: z.array(z.unknown()).max(MAX_AUDIO_LIBRARY_ITEMS),
  audioFiles: z.unknown(),
});

export class DocumentFileError extends Error {}

export type ImportedFile =
  { kind: "table"; document: TabletopDocument } | { kind: "scene"; document: TabletopDocument };

export function slugOf(title: string, fallback: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || fallback;
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function jsonBlob(value: unknown): Blob {
  return new Blob([JSON.stringify(value)], { type: "application/json" });
}

export function downloadDocument(document: TabletopDocument): void {
  download(jsonBlob(document), `${slugOf(document.title, "mesa")}.dicenode.json`);
}

async function packedAudio(sounds: readonly AudioLibraryItem[], fetchFile?: FetchSoundFile) {
  const files: Record<string, string> = {};
  for (const { blobId, assetId = null } of sounds) {
    const blob = blobId && ((await loadAudio(blobId)) ?? (await fetchFile?.(blobId, assetId)));
    if (blobId && blob) {
      files[blobId] = await toDataUrl(blob);
    }
  }
  return files;
}

async function zipped(value: unknown): Promise<Blob> {
  return new Response(jsonBlob(value).stream().pipeThrough(new CompressionStream("gzip"))).blob();
}

export async function downloadPackage(
  document: TabletopDocument,
  fetchFile?: FetchSoundFile,
): Promise<void> {
  const files = await packedAudio(document.audioLibrary, fetchFile);
  download(
    await zipped({ ...document, audioFiles: files }),
    `${slugOf(document.title, "mesa")}.dicenode`,
  );
}

export async function downloadSounds(
  { title, audioLibrary }: Pick<TabletopDocument, "title" | "audioLibrary">,
  fetchFile?: FetchSoundFile,
): Promise<void> {
  const files = await packedAudio(audioLibrary, fetchFile);
  download(
    await zipped({ kind: SOUNDS_KIND, sounds: audioLibrary, audioFiles: files }),
    `${slugOf(title, "mesa")}.sons.dicenode`,
  );
}

export async function downloadScene(
  document: TabletopDocument,
  sceneId: string,
  fetchFile?: FetchSoundFile,
): Promise<void> {
  const scene = findScene(document, sceneId);
  if (!scene) {
    return;
  }
  const tokenIds = new Set(scene.tokens.map((token) => token.libraryId));
  const objectIds = new Set(scene.objects.map((object) => object.libraryId));
  const { trackId, playlist, ambience } = scene.audio;
  const triggerIds = scene.templates.flatMap(({ soundId }) => soundId ?? []);
  const audioIds = new Set([trackId, ...playlist, ...ambience, ...triggerIds]);
  const audioLibrary = document.audioLibrary.filter((item) => audioIds.has(item.id));
  const { images, tokenLibrary } = pruneImages({
    images: document.images,
    tokenLibrary: document.tokenLibrary.filter((item) => tokenIds.has(item.id)),
  });
  const files = await packedAudio(audioLibrary, fetchFile);
  download(
    await zipped({
      kind: SCENE_KIND,
      version: document.version,
      title: scene.name,
      images,
      scenes: [scene],
      tokenLibrary,
      objectLibrary: document.objectLibrary.filter((item) => objectIds.has(item.id)),
      audioLibrary: audioLibrary.filter(({ url, blobId }) => url || (blobId && files[blobId])),
      audioFiles: files,
    }),
    `${slugOf(scene.name, "cena")}.cena.dicenode`,
  );
}

async function textOf(file: File): Promise<string> {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x1f || head[1] !== 0x8b) {
    return file.text();
  }
  return new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).text();
}

async function withRestoredFiles(
  files: unknown,
  sounds: AudioLibraryItem[],
): Promise<AudioLibraryItem[]> {
  const parsed = audioFiles.safeParse(files);
  if (!parsed.success) {
    return sounds;
  }
  const ids = new Map<string, string>();
  for (const [oldId, dataUrl] of Object.entries(parsed.data)) {
    ids.set(oldId, await storeAudio(await (await fetch(dataUrl)).blob()));
  }
  return sounds.map(({ assetId, ...item }) => {
    const restored = item.blobId && ids.get(item.blobId);
    return restored ? { ...item, blobId: restored } : { ...item, ...(assetId && { assetId }) };
  });
}

async function readPacked(file: File): Promise<object> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new DocumentFileError("O arquivo passa de 200 MB.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(await textOf(file));
  } catch {
    parsed = null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new DocumentFileError(`${file.name} não é um arquivo do DiceNode.`);
  }
  return parsed;
}

function filesIn(parsed: object): unknown {
  return "audioFiles" in parsed ? parsed.audioFiles : undefined;
}

export async function readSoundsFile(file: File): Promise<AudioLibraryItem[]> {
  const pack = soundsPack.safeParse(await readPacked(file));
  if (!pack.success) {
    throw new DocumentFileError(`${file.name} não é um pacote de sons.`);
  }
  const sounds = pack.data.sounds.flatMap((entry) => {
    const item = audioLibraryItem.safeParse(entry);
    return item.success ? [{ ...item.data, id: createId("audio") }] : [];
  });
  return withRestoredFiles(pack.data.audioFiles, sounds);
}

export async function readDocumentFile(file: File): Promise<ImportedFile> {
  const parsed = await readPacked(file);
  if ("kind" in parsed && parsed.kind === SOUNDS_KIND) {
    throw new DocumentFileError("Este é um pacote de sons. Abra pelo painel Áudio.");
  }
  const document = normalizeTabletopDocument(parsed);
  const audioLibrary = await withRestoredFiles(filesIn(parsed), document.audioLibrary);
  const kind = "kind" in parsed && parsed.kind === SCENE_KIND ? "scene" : "table";
  return { kind, document: { ...document, audioLibrary } };
}
