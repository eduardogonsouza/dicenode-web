import { createId } from "@/utils/id";
import { playerScene } from "./document";
import { uniqueName } from "./geometry";
import { MAX_FOLDER_NAME } from "./limits";
import { patchScene, updateDocument } from "./operations";
import type { ReversibleDocumentCommand, TabletopDocument, TabletopScene } from "@/types/tabletop";

export function sceneNumber(scenes: readonly TabletopScene[], sceneId: string): string {
  return String(scenes.findIndex((scene) => scene.id === sceneId) + 1).padStart(2, "0");
}

function withFreshIds(scene: TabletopScene): TabletopScene {
  const groups = new Map<string, string>();
  const groupOf = (groupId: string | undefined) => {
    if (groupId === undefined) {
      return undefined;
    }
    const fresh = groups.get(groupId) ?? createId("group");
    groups.set(groupId, fresh);
    return fresh;
  };
  return {
    ...structuredClone(scene),
    id: createId("scene"),
    tokens: scene.tokens.map((token) => ({
      ...token,
      id: createId("token"),
      groupId: groupOf(token.groupId),
    })),
    objects: scene.objects.map((object) => ({
      ...object,
      id: createId("object"),
      groupId: groupOf(object.groupId),
    })),
  };
}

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
      ...withFreshIds(source),
      name: uniqueName(
        `${source.name} (cópia)`,
        current.scenes.map((scene) => scene.name),
      ),
    };
    const scenes = current.scenes.toSpliced(index + 1, 0, copy);
    return { ...current, scenes, activeSceneId: copy.id };
  });
}

export function setSceneFolder(
  document: TabletopDocument,
  sceneId: string,
  folder: string,
): ReversibleDocumentCommand | null {
  const name = folder.trim().slice(0, MAX_FOLDER_NAME).trim() || undefined;
  return patchScene(document, sceneId, () => ({ folder: name }));
}

export interface SceneGroup {
  folder?: string;
  scenes: TabletopScene[];
}

export function groupScenes(scenes: TabletopScene[]): SceneGroup[] {
  const groups: SceneGroup[] = [];
  const folders = new Map<string, SceneGroup>();
  for (const scene of scenes) {
    const known = scene.folder ? folders.get(scene.folder) : undefined;
    if (known) {
      known.scenes.push(scene);
      continue;
    }
    const group = { folder: scene.folder, scenes: [scene] };
    groups.push(group);
    if (scene.folder) {
      folders.set(scene.folder, group);
    }
  }
  return groups;
}

export function foldersOf(scenes: TabletopScene[]): string[] {
  return groupScenes(scenes).flatMap(({ folder }) => folder ?? []);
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
  if (!scene) {
    return null;
  }
  return updateDocument(document, (current) => {
    const copy = {
      ...withFreshIds(scene),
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
    const wasLive = playerScene(current).id === sceneId;
    return {
      ...current,
      scenes,
      activeSceneId: current.activeSceneId === sceneId ? fallback : current.activeSceneId,
      playerSceneId: wasLive ? fallback : current.playerSceneId,
      shownToPlayers: current.shownToPlayers && !wasLive,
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
