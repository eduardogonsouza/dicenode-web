import { MAX_AUDIO_LIBRARY_ITEMS, MAX_LIBRARY_ITEMS } from "./limits";
import { updateDocument } from "./operations";
import {
  audioLibraryItem,
  objectLibraryItem,
  tokenLibraryItem,
} from "@/utils/tabletop/model/schema";
import type { AccountLibraryEntry } from "@/types/editor";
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

export interface LibraryEntry {
  id: string;
  name: string;
  image: string | null;
  source: string | null;
}

const OBJECT_BASE_SIZE = 100;

export function libraryEntries(
  document: TabletopDocument,
  kind: EntityKind,
  account: readonly AccountLibraryEntry[],
): LibraryEntry[] {
  const own = (kind === "token" ? document.tokenLibrary : document.objectLibrary).map(
    ({ id, name, imageDataUrl }) => ({ id, name, image: imageDataUrl, source: null }),
  );
  const ownIds = new Set(own.map((entry) => entry.id));
  const archived = account
    .filter((entry) => entry.kind === kind && !ownIds.has(entry.id))
    .map(({ id, name, image, source }) => ({ id, name, image, source }));
  return [...own, ...archived];
}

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

export function linkTokenToLibraryItem(
  document: TabletopDocument,
  tokenId: string,
  item: TokenLibraryItem,
): TabletopDocument {
  const known = document.tokenLibrary.some((entry) => entry.id === item.id);
  return {
    ...document,
    tokenLibrary: known ? document.tokenLibrary : [...document.tokenLibrary, item],
    scenes: document.scenes.map((scene) =>
      scene.tokens.some((token) => token.id === tokenId)
        ? {
            ...scene,
            tokens: scene.tokens.map((token) =>
              token.id === tokenId
                ? { ...token, libraryId: item.id, creatureId: item.creatureId }
                : token,
            ),
          }
        : scene,
    ),
  };
}
