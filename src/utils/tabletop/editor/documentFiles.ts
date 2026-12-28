import { z } from "zod";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { findScene } from "@/utils/tabletop/model/document";
import { loadAudio, storeAudio } from "./persistence";
import { toDataUrl } from "./imageFiles";
import type { TabletopDocument } from "@/types/tabletop";

const MAX_IMPORT_BYTES = 200 * 1024 * 1024;
const SCENE_KIND = "dicenode-scene";
const audioFiles = z.record(z.string(), z.string().regex(/^data:audio\/[\w.+-]+;base64,/));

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

export async function downloadPackage(document: TabletopDocument): Promise<void> {
  const files: Record<string, string> = {};
  for (const item of document.audioLibrary) {
    const blob = item.blobId ? await loadAudio(item.blobId) : null;
    if (item.blobId && blob) {
      files[item.blobId] = await toDataUrl(blob);
    }
  }
  const packed = jsonBlob({ ...document, audioFiles: files })
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  download(await new Response(packed).blob(), `${slugOf(document.title, "mesa")}.dicenode`);
}

export function downloadScene(document: TabletopDocument, sceneId: string): void {
  const scene = findScene(document, sceneId);
  if (!scene) {
    return;
  }
  const tokenIds = new Set(scene.tokens.map((token) => token.libraryId));
  const objectIds = new Set(scene.objects.map((object) => object.libraryId));
  const audioIds = new Set([scene.audio.trackId, ...scene.audio.playlist]);
  download(
    jsonBlob({
      kind: SCENE_KIND,
      title: scene.name,
      scenes: [scene],
      tokenLibrary: document.tokenLibrary.filter((item) => tokenIds.has(item.id)),
      objectLibrary: document.objectLibrary.filter((item) => objectIds.has(item.id)),
      audioLibrary: document.audioLibrary.filter((item) => item.url && audioIds.has(item.id)),
    }),
    `${slugOf(scene.name, "cena")}.cena.dicenode.json`,
  );
}

async function textOf(file: File): Promise<string> {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x1f || head[1] !== 0x8b) {
    return file.text();
  }
  return new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).text();
}

async function restoreAudio(files: unknown, document: TabletopDocument) {
  const parsed = audioFiles.safeParse(files);
  if (!parsed.success) {
    return document;
  }
  const ids = new Map<string, string>();
  for (const [oldId, dataUrl] of Object.entries(parsed.data)) {
    ids.set(oldId, await storeAudio(await (await fetch(dataUrl)).blob()));
  }
  return {
    ...document,
    audioLibrary: document.audioLibrary.map((item) => ({
      ...item,
      blobId: (item.blobId && ids.get(item.blobId)) ?? item.blobId,
    })),
  };
}

export async function readDocumentFile(file: File): Promise<ImportedFile> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new DocumentFileError("O arquivo passa de 200 MB.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(await textOf(file));
  } catch {
    throw new DocumentFileError(`${file.name} não é um arquivo de mesa.`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new DocumentFileError(`${file.name} não é um arquivo de mesa.`);
  }
  const document = normalizeTabletopDocument(parsed);
  if ("kind" in parsed && parsed.kind === SCENE_KIND) {
    return { kind: "scene", document };
  }
  const audio = "audioFiles" in parsed ? parsed.audioFiles : undefined;
  return { kind: "table", document: await restoreAudio(audio, document) };
}
