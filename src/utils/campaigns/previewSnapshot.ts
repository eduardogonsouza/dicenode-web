interface RawEntity {
  id?: unknown;
  libraryId?: unknown;
}

interface RawScene extends RawEntity {
  tokens?: RawEntity[];
  objects?: RawEntity[];
}

interface RawSnapshot {
  scenes?: RawScene[];
  activeSceneId?: unknown;
  playerSceneId?: unknown;
  tokenLibrary?: RawEntity[];
  objectLibrary?: RawEntity[];
}

const libraryIdsOf = (entities: RawEntity[] | undefined) =>
  new Set((entities ?? []).map((entity) => entity.libraryId));

const usedBy = (library: RawEntity[] | undefined, ids: Set<unknown>) =>
  (library ?? []).filter((item) => ids.has(item.id));

export function previewSnapshot(raw: unknown): unknown {
  const snapshot = raw as RawSnapshot;
  const scenes = snapshot.scenes ?? [];
  const byId = (id: unknown) => scenes.find((scene) => scene.id === id);
  const scene = byId(snapshot.playerSceneId) ?? byId(snapshot.activeSceneId) ?? scenes[0];
  return {
    ...snapshot,
    scenes: scene ? [scene] : [],
    tokenLibrary: usedBy(snapshot.tokenLibrary, libraryIdsOf(scene?.tokens)),
    objectLibrary: usedBy(snapshot.objectLibrary, libraryIdsOf(scene?.objects)),
    audioLibrary: [],
  };
}
