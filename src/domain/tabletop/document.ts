import { createId } from "@/domain/ids";
import { readText } from "@/domain/read";
import { WORLD_HEIGHT, WORLD_WIDTH } from "./limits";
import type { InitiativeState, TabletopDocument, TabletopScene } from "./types";

export function createBlankScene(name = "Nova cena"): TabletopScene {
  return {
    id: createId("scene"),
    name: readText(name, "Nova cena"),
    world: { width: WORLD_WIDTH, height: WORLD_HEIGHT },
    background: { color: "#1a1a21", imageDataUrl: null, imageName: null, fit: "cover" },
    grid: { visible: true, size: 50, color: "#ffffff", opacity: 0.18, metersPerCell: 1.5 },
    objects: [],
    tokens: [],
    fog: { baseHidden: false, strokes: [], exploration: false, explored: [] },
    drawings: [],
    templates: [],
    doors: [],
    lighting: { darkness: 0, color: "#05050a" },
    audio: { trackId: null, volume: 1, playlist: [], shuffle: false },
  };
}

export function createEmptyInitiative(): InitiativeState {
  return { combatants: [], round: 1, currentTurnIndex: 0 };
}

export function createInitialDocument(): TabletopDocument {
  const scene = createBlankScene("Cena 1");
  return {
    version: 2,
    title: "Nova mesa",
    scenes: [scene],
    activeSceneId: scene.id,
    playerSceneId: null,
    tokenLibrary: [],
    objectLibrary: [],
    audioLibrary: [],
    initiative: createEmptyInitiative(),
    updatedAt: new Date().toISOString(),
  };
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
  const pinned =
    document.playerSceneId === null ? undefined : findScene(document, document.playerSceneId);
  return pinned ?? activeScene(document);
}

export function updateScene(
  document: TabletopDocument,
  sceneId: string,
  update: (scene: TabletopScene) => TabletopScene,
): TabletopDocument {
  const index = document.scenes.findIndex((scene) => scene.id === sceneId);
  const current = document.scenes[index];
  if (!current) {
    return document;
  }
  const next = update(current);
  if (next === current) {
    return document;
  }
  const scenes = document.scenes.slice();
  scenes[index] = next;
  return { ...document, scenes };
}
