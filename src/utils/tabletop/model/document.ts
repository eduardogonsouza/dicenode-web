import { parseScene } from "@/utils/tabletop/model/schema";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";

export function createBlankScene(name = "Nova cena"): TabletopScene {
  return parseScene({ name });
}

export function findScene(document: TabletopDocument, sceneId: string): TabletopScene | undefined {
  return document.scenes.find((scene) => scene.id === sceneId);
}

export function activeScene(document: TabletopDocument): TabletopScene {
  const scene = findScene(document, document.activeSceneId) ?? document.scenes[0];
  if (!scene) {
    throw new Error("a mesa precisa de pelo menos uma cena");
  }
  return scene;
}

export function playerScene(document: TabletopDocument): TabletopScene {
  const pinned = document.playerSceneId ? findScene(document, document.playerSceneId) : undefined;
  return pinned ?? activeScene(document);
}

export function updateScene(
  document: TabletopDocument,
  sceneId: string,
  update: (scene: TabletopScene) => TabletopScene,
): TabletopDocument {
  const current = findScene(document, sceneId);
  const next = current && update(current);
  if (!next || next === current) {
    return document;
  }
  return {
    ...document,
    scenes: document.scenes.map((scene) => (scene === current ? next : scene)),
  };
}

export function isEmptyScene(scene: TabletopScene) {
  return (
    scene.background.imageDataUrl === null &&
    scene.tokens.length === 0 &&
    scene.objects.length === 0 &&
    scene.drawings.length === 0 &&
    scene.templates.length === 0 &&
    scene.doors.length === 0 &&
    scene.fog.strokes.length === 0 &&
    !scene.fog.baseHidden
  );
}
