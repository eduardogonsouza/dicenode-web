import { MAX_AUDIO_LIBRARY_ITEMS, MAX_LIBRARY_ITEMS } from "./limits";
import { updateDocument } from "./operations";
import { audioLibraryItem, objectLibraryItem, tokenLibraryItem } from "./schema";
import type {
  EntityKind,
  ObjectLibraryItem,
  ReversibleDocumentCommand,
  TabletopDocument,
  TokenLibraryItem,
} from "@/types/tabletop";

export interface ImageDraft {
  name: string;
  imageDataUrl: string;
  width: number;
  height: number;
}

const OBJECT_BASE_SIZE = 100;

export function tokenItemFrom(draft: Partial<ImageDraft>): TokenLibraryItem {
  return tokenLibraryItem.parse({
    name: draft.name,
    imageDataUrl: draft.imageDataUrl ?? null,
    color: "#e9e3cf",
  });
}

export function objectItemFrom(draft: ImageDraft): ObjectLibraryItem {
  const ratio = draft.width / Math.max(1, draft.height);
  return objectLibraryItem.parse({
    name: draft.name,
    imageDataUrl: draft.imageDataUrl,
    defaultWidth: ratio >= 1 ? OBJECT_BASE_SIZE * ratio : OBJECT_BASE_SIZE,
    defaultHeight: ratio >= 1 ? OBJECT_BASE_SIZE : OBJECT_BASE_SIZE / ratio,
  });
}

export function addLibraryItems(
  document: TabletopDocument,
  tokens: TokenLibraryItem[],
  objects: ObjectLibraryItem[],
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    tokenLibrary: [...current.tokenLibrary, ...tokens].slice(0, MAX_LIBRARY_ITEMS),
    objectLibrary: [...current.objectLibrary, ...objects].slice(0, MAX_LIBRARY_ITEMS),
  }));
}

export function renameLibraryItem(
  document: TabletopDocument,
  kind: EntityKind,
  itemId: string,
  name: string,
): ReversibleDocumentCommand | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return null;
  }
  const rename = <T extends { id: string; name: string }>(items: T[]) =>
    items.map((item) => (item.id === itemId ? { ...item, name: trimmed } : item));
  return updateDocument(document, (current) =>
    kind === "token"
      ? { ...current, tokenLibrary: rename(current.tokenLibrary) }
      : { ...current, objectLibrary: rename(current.objectLibrary) },
  );
}

export function removeLibraryItem(
  document: TabletopDocument,
  kind: EntityKind,
  itemId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => {
    if (kind === "token") {
      return {
        ...current,
        tokenLibrary: current.tokenLibrary.filter((item) => item.id !== itemId),
        scenes: current.scenes.map((scene) =>
          scene.tokens.some((token) => token.libraryId === itemId)
            ? {
                ...scene,
                tokens: scene.tokens.map((token) =>
                  token.libraryId === itemId ? { ...token, libraryId: null } : token,
                ),
              }
            : scene,
        ),
      };
    }
    return {
      ...current,
      objectLibrary: current.objectLibrary.filter((item) => item.id !== itemId),
      scenes: current.scenes.map((scene) =>
        scene.objects.some((object) => object.libraryId === itemId)
          ? { ...scene, objects: scene.objects.filter((object) => object.libraryId !== itemId) }
          : scene,
      ),
    };
  });
}

export function addAudioItem(
  document: TabletopDocument,
  draft: { name: string; kind: "music" | "sfx"; url?: string; blobId?: string },
): ReversibleDocumentCommand | null {
  const parsed = audioLibraryItem.safeParse({
    name: draft.name,
    kind: draft.kind,
    url: draft.url ?? null,
    blobId: draft.blobId ?? null,
  });
  if (!parsed.success) {
    return null;
  }
  return updateDocument(document, (current) => ({
    ...current,
    audioLibrary: [...current.audioLibrary, parsed.data].slice(0, MAX_AUDIO_LIBRARY_ITEMS),
  }));
}

export function removeAudioItem(
  document: TabletopDocument,
  itemId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    audioLibrary: current.audioLibrary.filter((item) => item.id !== itemId),
    scenes: current.scenes.map((scene) =>
      scene.audio.trackId === itemId || scene.audio.playlist.includes(itemId)
        ? {
            ...scene,
            audio: {
              ...scene.audio,
              trackId: scene.audio.trackId === itemId ? null : scene.audio.trackId,
              playlist: scene.audio.playlist.filter((id) => id !== itemId),
            },
          }
        : scene,
    ),
  }));
}
