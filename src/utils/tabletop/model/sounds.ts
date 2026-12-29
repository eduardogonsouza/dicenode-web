import type {
  AudioLibraryItem,
  ReversibleDocumentCommand,
  SceneAudio,
  SoundMixer,
  TabletopDocument,
} from "@/types/tabletop";
import { loopsByDefault, type SoundKind } from "@/utils/sound/kinds";
import { updateScene } from "./document";
import { updateDocument } from "./operations";
import { audioLibraryItem } from "./schema";

export type SoundDraft = Pick<AudioLibraryItem, "name" | "kind"> &
  Partial<Pick<AudioLibraryItem, "url" | "blobId" | "assetId" | "volume" | "loop" | "favorite">>;

export type SoundPatch = Partial<
  Pick<AudioLibraryItem, "name" | "kind" | "volume" | "loop" | "favorite">
>;

export function soundsFrom(drafts: readonly SoundDraft[]): AudioLibraryItem[] {
  return drafts.flatMap((draft) => {
    const parsed = audioLibraryItem.safeParse({ url: null, blobId: null, ...draft });
    return parsed.success ? [parsed.data] : [];
  });
}

export function addSounds(
  document: TabletopDocument,
  sounds: readonly AudioLibraryItem[],
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    audioLibrary: [...current.audioLibrary, ...sounds],
  }));
}

function withSound(
  document: TabletopDocument,
  itemId: string,
  change: (item: AudioLibraryItem) => AudioLibraryItem,
): TabletopDocument {
  return {
    ...document,
    audioLibrary: document.audioLibrary.map((item) => (item.id === itemId ? change(item) : item)),
  };
}

export function patchSound(
  document: TabletopDocument,
  itemId: string,
  patch: SoundPatch,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) =>
    withSound(current, itemId, (item) => ({
      ...item,
      ...(patch.kind && patch.kind !== item.kind && { loop: loopsByDefault(patch.kind) }),
      ...patch,
    })),
  );
}

export function removeSound(
  document: TabletopDocument,
  itemId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    audioLibrary: current.audioLibrary.filter((item) => item.id !== itemId),
  }));
}

export function withStoredSound(
  document: TabletopDocument,
  blobId: string,
  patch: Partial<Pick<AudioLibraryItem, "blobId" | "assetId">>,
): TabletopDocument {
  return {
    ...document,
    audioLibrary: document.audioLibrary.map((item) =>
      item.blobId === blobId ? { ...item, ...patch } : item,
    ),
  };
}

export function withSceneAudio(
  document: TabletopDocument,
  sceneId: string,
  change: (audio: SceneAudio) => Partial<SceneAudio>,
): TabletopDocument {
  return updateScene(document, sceneId, (scene) => {
    const patch = change(scene.audio);
    return patch === scene.audio ? scene : { ...scene, audio: { ...scene.audio, ...patch } };
  });
}

export function withMixer(
  document: TabletopDocument,
  patch: Partial<Omit<SoundMixer, "channels">>,
): TabletopDocument {
  return { ...document, mixer: { ...document.mixer, ...patch } };
}

export function withChannel(
  document: TabletopDocument,
  kind: SoundKind,
  patch: Partial<SoundMixer["channels"][SoundKind]>,
): TabletopDocument {
  const { channels } = document.mixer;
  return {
    ...document,
    mixer: {
      ...document.mixer,
      channels: { ...channels, [kind]: { ...channels[kind], ...patch } },
    },
  };
}

export function keepingSound(before: TabletopDocument, after: TabletopDocument): TabletopDocument {
  const current = new Map(before.scenes.map((scene) => [scene.id, scene.audio]));
  return after.scenes.reduce(
    (document, { id }) => withSceneAudio(document, id, (audio) => current.get(id) ?? audio),
    after,
  );
}
