import {
  createAppendDrawStrokeCommand,
  createAppendFogStrokeCommand,
  createPatchSceneCommand,
  createPatchTokenCommand,
  createStructuralCommand,
} from "./commands";
import { clamp } from "@/utils/schema";
import { createBlankScene, findScene } from "./document";
import { clampToWorld, computeDoorFogBounds, uniqueName } from "./geometry";
import { WORLD_HEIGHT, WORLD_WIDTH } from "./limits";
import {
  areaTemplate,
  door as doorSchema,
  token as tokenSchema,
} from "@/utils/tabletop/model/schema";
import type {
  AreaTemplate,
  DrawStroke,
  FogStroke,
  Point,
  ReversibleDocumentCommand,
  SceneSection,
  ScenePatch,
  Segment,
  TableOptions,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";

const DOOR_FOG_PREFIX = "door-fog-";

function doorFogStrokeId(doorId: string): string {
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

export function setTableOptions(
  document: TabletopDocument,
  patch: Partial<TableOptions>,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    options: { ...current.options, ...patch },
  }));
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
  init: Partial<TokenEntity> = {},
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const name = uniqueName(
      init.name ?? "Token 1",
      scene.tokens.map((entity) => entity.name),
    );
    const created = tokenSchema.parse({
      ...init,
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

export function clampTemplateDelta([origin, target]: Segment, delta: Point): Point {
  const minX = Math.max(-origin.x, -target.x);
  const maxX = Math.min(WORLD_WIDTH - origin.x, WORLD_WIDTH - target.x);
  const minY = Math.max(-origin.y, -target.y);
  const maxY = Math.min(WORLD_HEIGHT - origin.y, WORLD_HEIGHT - target.y);
  return {
    x: minX <= maxX ? clamp(delta.x, minX, maxX) : delta.x,
    y: minY <= maxY ? clamp(delta.y, minY, maxY) : delta.y,
  };
}

function changeTemplate(
  document: TabletopDocument,
  sceneId: string,
  templateId: string,
  change: (template: AreaTemplate) => AreaTemplate,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) =>
    scene.templates.some((template) => template.id === templateId)
      ? {
          templates: scene.templates.map((template) =>
            template.id === templateId ? change(template) : template,
          ),
        }
      : {},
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

export function moveTemplate(
  document: TabletopDocument,
  sceneId: string,
  templateId: string,
  delta: Point,
): ReversibleDocumentCommand | null {
  return changeTemplate(document, sceneId, templateId, (template) => {
    const shift = clampTemplateDelta(template.points, delta);
    const [origin, target] = template.points;
    return {
      ...template,
      points: [
        clampToWorld({ x: origin.x + shift.x, y: origin.y + shift.y }),
        clampToWorld({ x: target.x + shift.x, y: target.y + shift.y }),
      ],
    };
  });
}

export function moveTemplatePoints(
  document: TabletopDocument,
  sceneId: string,
  templateId: string,
  points: Segment,
): ReversibleDocumentCommand | null {
  return changeTemplate(document, sceneId, templateId, (template) => ({
    ...template,
    points: [clampToWorld(points[0]), clampToWorld(points[1])],
  }));
}

export function rotateTemplate(
  document: TabletopDocument,
  sceneId: string,
  templateId: string,
  degrees: number,
): ReversibleDocumentCommand | null {
  const radians = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  return changeTemplate(document, sceneId, templateId, (template) => {
    const [origin, target] = template.points;
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    return {
      ...template,
      points: [
        origin,
        clampToWorld({
          x: origin.x + dx * cos - dy * sin,
          y: origin.y + dx * sin + dy * cos,
        }),
      ],
    };
  });
}

export function patchTemplate(
  document: TabletopDocument,
  sceneId: string,
  templateId: string,
  patch: Partial<Pick<AreaTemplate, "label" | "color">>,
): ReversibleDocumentCommand | null {
  return changeTemplate(document, sceneId, templateId, (template) => ({
    ...template,
    ...(patch.label !== undefined && { label: patch.label.trim().slice(0, 40) }),
    ...(patch.color !== undefined && { color: patch.color }),
  }));
}

export function removeTemplate(document: TabletopDocument, sceneId: string, templateId: string) {
  return patchScene(document, sceneId, (scene) => {
    const templates = scene.templates.filter((template) => template.id !== templateId);
    return templates.length === scene.templates.length ? {} : { templates };
  });
}

export function clearTemplates(document: TabletopDocument, sceneId: string) {
  return patchScene(document, sceneId, (scene) =>
    scene.templates.length === 0 ? {} : { templates: [] },
  );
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
    if (!door || (door.locked && !door.open)) {
      return {};
    }
    const open = !door.open;
    const strokeId = doorFogStrokeId(doorId);
    const strokes = scene.fog.strokes.filter((stroke) => stroke.id !== strokeId);
    const reveal = revealStroke(doorId, door.points);
    return {
      doors: scene.doors.map((candidate) =>
        candidate.id === doorId
          ? { ...candidate, open, secret: open ? false : candidate.secret }
          : candidate,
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

export function toggleDoorFlag(
  document: TabletopDocument,
  sceneId: string,
  doorId: string,
  flag: "locked" | "secret",
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => ({
    doors: scene.doors.map((candidate) =>
      candidate.id === doorId ? { ...candidate, [flag]: !candidate[flag] } : candidate,
    ),
  }));
}

export function removeDoor(document: TabletopDocument, sceneId: string, doorId: string) {
  return patchScene(document, sceneId, (scene) => {
    if (!scene.doors.some((candidate) => candidate.id === doorId)) {
      return {};
    }
    const strokeId = doorFogStrokeId(doorId);
    return {
      doors: scene.doors.filter((candidate) => candidate.id !== doorId),
      fog: { ...scene.fog, strokes: scene.fog.strokes.filter((stroke) => stroke.id !== strokeId) },
    };
  });
}

export function moveDoorPoints(
  document: TabletopDocument,
  sceneId: string,
  doorId: string,
  points: Segment,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const door = scene.doors.find((candidate) => candidate.id === doorId);
    if (!door) {
      return {};
    }
    const strokeId = doorFogStrokeId(doorId);
    return {
      doors: scene.doors.map((candidate) =>
        candidate.id === doorId ? { ...candidate, points } : candidate,
      ),
      ...(door.open && {
        fog: {
          ...scene.fog,
          strokes: scene.fog.strokes.map((stroke) =>
            stroke.id === strokeId ? revealStroke(doorId, points) : stroke,
          ),
        },
      }),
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
