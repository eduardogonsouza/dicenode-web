import { createId } from "@/utils/id";
import { uniqueName } from "./geometry";
import { MAX_SCENES } from "./limits";
import { updateDocument } from "./operations";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

export function duplicateScene(
  document: TabletopDocument,
  sceneId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => {
    const index = current.scenes.findIndex((scene) => scene.id === sceneId);
    const source = current.scenes[index];
    if (!source) {
      return current;
    }
    const copy = {
      ...structuredClone(source),
      id: createId("scene"),
      name: uniqueName(
        `${source.name} (cópia)`,
        current.scenes.map((scene) => scene.name),
      ),
    };
    const scenes = current.scenes.toSpliced(index + 1, 0, copy);
    return { ...current, scenes, activeSceneId: copy.id };
  });
}

function missingFrom<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const known = new Set(current.map((item) => item.id));
  return incoming.filter((item) => !known.has(item.id));
}

export function importScene(
  document: TabletopDocument,
  source: TabletopDocument,
): ReversibleDocumentCommand | null {
  const [scene] = source.scenes;
  if (!scene || document.scenes.length >= MAX_SCENES) {
    return null;
  }
  return updateDocument(document, (current) => {
    const copy = {
      ...scene,
      id: createId("scene"),
      name: uniqueName(
        scene.name,
        current.scenes.map((entry) => entry.name),
      ),
    };
    return {
      ...current,
      scenes: [...current.scenes, copy],
      activeSceneId: copy.id,
      tokenLibrary: [
        ...current.tokenLibrary,
        ...missingFrom(current.tokenLibrary, source.tokenLibrary),
      ],
      objectLibrary: [
        ...current.objectLibrary,
        ...missingFrom(current.objectLibrary, source.objectLibrary),
      ],
      audioLibrary: [
        ...current.audioLibrary,
        ...missingFrom(current.audioLibrary, source.audioLibrary),
      ],
    };
  });
}

export function deleteScene(
  document: TabletopDocument,
  sceneId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => {
    const index = current.scenes.findIndex((scene) => scene.id === sceneId);
    if (index < 0 || current.scenes.length === 1) {
      return current;
    }
    const scenes = current.scenes.filter((scene) => scene.id !== sceneId);
    const fallback = scenes[Math.min(index, scenes.length - 1)]?.id ?? current.activeSceneId;
    return {
      ...current,
      scenes,
      activeSceneId: current.activeSceneId === sceneId ? fallback : current.activeSceneId,
      playerSceneId: current.playerSceneId === sceneId ? fallback : current.playerSceneId,
    };
  });
}

export function moveScene(
  document: TabletopDocument,
  sceneId: string,
  offset: -1 | 1,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => {
    const index = current.scenes.findIndex((scene) => scene.id === sceneId);
    const target = index + offset;
    const scene = current.scenes[index];
    if (!scene || target < 0 || target >= current.scenes.length) {
      return current;
    }
    const scenes = current.scenes.toSpliced(index, 1).toSpliced(target, 0, scene);
    return { ...current, scenes };
  });
}
