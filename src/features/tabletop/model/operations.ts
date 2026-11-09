import {
  createAppendDrawStrokeCommand,
  createAppendFogStrokeCommand,
  createPatchSceneCommand,
  createPatchTokenCommand,
  createStructuralCommand,
} from "./commands";
import { createBlankScene, findScene } from "./document";
import { computeDoorFogBounds, uniqueName } from "./geometry";
import { areaTemplate, door as doorSchema, token as tokenSchema } from "./schema";
import type {
  AreaTemplate,
  DrawStroke,
  FogStroke,
  Point,
  ReversibleDocumentCommand,
  SceneSection,
  ScenePatch,
  Segment,
  TabletopDocument,
  TabletopScene,
} from "@/types/tabletop";

const DOOR_FOG_PREFIX = "door-fog-";

export function doorFogStrokeId(doorId: string): string {
  return `${DOOR_FOG_PREFIX}${doorId}`;
}

export function patchScene(
  document: TabletopDocument,
  sceneId: string,
  patch: (scene: TabletopScene) => ScenePatch,
): ReversibleDocumentCommand | null {
  const scene = findScene(document, sceneId);
  return scene ? createPatchSceneCommand(document, sceneId, patch(scene)) : null;
}

export function updateDocument(
  document: TabletopDocument,
  update: (document: TabletopDocument) => TabletopDocument,
): ReversibleDocumentCommand | null {
  return createStructuralCommand(document, update(document));
}

export function patchSceneSection<K extends SceneSection>(
  document: TabletopDocument,
  sceneId: string,
  section: K,
  values: Partial<TabletopScene[K]>,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => ({
    [section]: { ...scene[section], ...values },
  }));
}

function doorStrokes(strokes: FogStroke[]): FogStroke[] {
  return strokes.filter((stroke) => stroke.id.startsWith(DOOR_FOG_PREFIX));
}

export function placeToken(
  document: TabletopDocument,
  sceneId: string,
  point: Point,
  color: string,
  tokenId: string,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const name = uniqueName(
      "Token 1",
      scene.tokens.map((entity) => entity.name),
    );
    const created = tokenSchema.parse({
      id: tokenId,
      name,
      x: point.x,
      y: point.y,
      size: scene.grid.size,
      color,
    });
    return { tokens: [...scene.tokens, created] };
  });
}

export function moveToken(
  document: TabletopDocument,
  sceneId: string,
  tokenId: string,
  point: Point,
): ReversibleDocumentCommand | null {
  return createPatchTokenCommand(document, sceneId, tokenId, { x: point.x, y: point.y });
}

export function removeToken(
  document: TabletopDocument,
  sceneId: string,
  tokenId: string,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const tokens = scene.tokens.filter((entity) => entity.id !== tokenId);
    return tokens.length === scene.tokens.length ? {} : { tokens };
  });
}

export function addScene(document: TabletopDocument): {
  command: ReversibleDocumentCommand | null;
  sceneId: string;
} {
  const created = createBlankScene(`Cena ${document.scenes.length + 1}`);
  const next = { ...document, scenes: [...document.scenes, created], activeSceneId: created.id };
  return { command: createStructuralCommand(document, next), sceneId: created.id };
}

export function addFogStroke(
  document: TabletopDocument,
  sceneId: string,
  stroke: FogStroke,
): ReversibleDocumentCommand | null {
  const remembers = stroke.mode === "reveal" && findScene(document, sceneId)?.fog.exploration;
  if (!remembers) {
    return createAppendFogStrokeCommand(document, sceneId, stroke);
  }
  return patchScene(document, sceneId, (scene) => ({
    fog: {
      ...scene.fog,
      strokes: [...scene.fog.strokes, stroke],
      explored: [...scene.fog.explored, stroke],
    },
  }));
}

export function coverFog(document: TabletopDocument, sceneId: string, hidden: boolean) {
  return patchScene(document, sceneId, (scene) => ({
    fog: { ...scene.fog, baseHidden: hidden, strokes: doorStrokes(scene.fog.strokes) },
  }));
}

export function addDrawStroke(
  document: TabletopDocument,
  sceneId: string,
  stroke: DrawStroke,
): ReversibleDocumentCommand | null {
  return createAppendDrawStrokeCommand(document, sceneId, stroke);
}

export function clearDrawings(document: TabletopDocument, sceneId: string) {
  return patchScene(document, sceneId, (scene) =>
    scene.drawings.length === 0 ? {} : { drawings: [] },
  );
}

export function addTemplate(
  document: TabletopDocument,
  sceneId: string,
  template: Omit<AreaTemplate, "id">,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => ({
    templates: [...scene.templates, areaTemplate.parse(template)],
  }));
}

export function removeTemplate(document: TabletopDocument, sceneId: string, templateId: string) {
  return patchScene(document, sceneId, (scene) => {
    const templates = scene.templates.filter((template) => template.id !== templateId);
    return templates.length === scene.templates.length ? {} : { templates };
  });
}

export function addDoor(
  document: TabletopDocument,
  sceneId: string,
  points: Segment,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => ({
    doors: [...scene.doors, doorSchema.parse({ points })],
  }));
}

function revealStroke(doorId: string, points: Segment): FogStroke {
  return {
    id: doorFogStrokeId(doorId),
    mode: "reveal",
    shape: "rectangle",
    points: computeDoorFogBounds(points),
    size: 1,
  };
}

export function toggleDoor(
  document: TabletopDocument,
  sceneId: string,
  doorId: string,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const door = scene.doors.find((candidate) => candidate.id === doorId);
    if (!door) {
      return {};
    }
    const open = !door.open;
    const strokeId = doorFogStrokeId(doorId);
    const strokes = scene.fog.strokes.filter((stroke) => stroke.id !== strokeId);
    const reveal = revealStroke(doorId, door.points);
    return {
      doors: scene.doors.map((candidate) =>
        candidate.id === doorId ? { ...candidate, open } : candidate,
      ),
      fog: {
        ...scene.fog,
        strokes: open ? [...strokes, reveal] : strokes,
        explored:
          open && scene.fog.exploration
            ? [...scene.fog.explored.filter((stroke) => stroke.id !== strokeId), reveal]
            : scene.fog.explored,
      },
    };
  });
}

export function clearDoors(document: TabletopDocument, sceneId: string) {
  return patchScene(document, sceneId, (scene) =>
    scene.doors.length === 0
      ? {}
      : {
          doors: [],
          fog: {
            ...scene.fog,
            strokes: scene.fog.strokes.filter((stroke) => !stroke.id.startsWith(DOOR_FOG_PREFIX)),
          },
        },
  );
}
