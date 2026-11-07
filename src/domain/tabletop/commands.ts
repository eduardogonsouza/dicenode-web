import { diffTabletopChangeSet, sceneTabletopChangeSet, type TabletopChangeSet } from "./changeSet";
import { findScene, updateScene } from "./document";
import type {
  DrawStroke,
  FogStroke,
  ObjectEntity,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "./types";

export type Direction = "forward" | "backward";

export type ScenePatch = Partial<Omit<TabletopScene, "id">>;

type DocumentMetadata = Pick<
  TabletopDocument,
  "title" | "activeSceneId" | "tokenLibrary" | "objectLibrary" | "audioLibrary"
>;

const METADATA_KEYS: Array<keyof DocumentMetadata> = [
  "title",
  "activeSceneId",
  "tokenLibrary",
  "objectLibrary",
  "audioLibrary",
];

interface StructuralSceneChange {
  sceneId: string;
  before: TabletopScene | null;
  after: TabletopScene | null;
}

export type ReversibleDocumentCommand =
  | {
      kind: "patch-token";
      sceneId: string;
      tokenId: string;
      before: Partial<TokenEntity>;
      after: Partial<TokenEntity>;
    }
  | {
      kind: "patch-object";
      sceneId: string;
      objectId: string;
      before: Partial<ObjectEntity>;
      after: Partial<ObjectEntity>;
    }
  | { kind: "patch-scene"; sceneId: string; before: ScenePatch; after: ScenePatch }
  | { kind: "append-fog-stroke"; sceneId: string; stroke: FogStroke; index: number }
  | { kind: "append-draw-stroke"; sceneId: string; stroke: DrawStroke; index: number }
  | {
      kind: "structural";
      before: Partial<DocumentMetadata>;
      after: Partial<DocumentMetadata>;
      scenes: StructuralSceneChange[];
      beforeSceneOrder: string[];
      afterSceneOrder: string[];
    };

type StructuralCommand = Extract<ReversibleDocumentCommand, { kind: "structural" }>;

function patchValues<T extends object>(
  source: T,
  patch: Partial<T>,
): { before: Partial<T>; after: Partial<T> } | null {
  const before: Partial<T> = {};
  const after: Partial<T> = {};
  let changed = false;
  for (const key of Object.keys(patch) as Array<keyof T>) {
    if (Object.is(source[key], patch[key])) {
      continue;
    }
    before[key] = source[key];
    after[key] = patch[key];
    changed = true;
  }
  return changed ? { before, after } : null;
}

export function createPatchTokenCommand(
  document: TabletopDocument,
  sceneId: string,
  tokenId: string,
  patch: Partial<TokenEntity>,
): ReversibleDocumentCommand | null {
  const token = findScene(document, sceneId)?.tokens.find((candidate) => candidate.id === tokenId);
  const values = token ? patchValues(token, patch) : null;
  return values ? { kind: "patch-token", sceneId, tokenId, ...values } : null;
}

export function createPatchObjectCommand(
  document: TabletopDocument,
  sceneId: string,
  objectId: string,
  patch: Partial<ObjectEntity>,
): ReversibleDocumentCommand | null {
  const object = findScene(document, sceneId)?.objects.find(
    (candidate) => candidate.id === objectId,
  );
  const values = object ? patchValues(object, patch) : null;
  return values ? { kind: "patch-object", sceneId, objectId, ...values } : null;
}

export function createPatchSceneCommand(
  document: TabletopDocument,
  sceneId: string,
  patch: ScenePatch,
): ReversibleDocumentCommand | null {
  const scene = findScene(document, sceneId);
  const values = scene ? patchValues<ScenePatch>(scene, patch) : null;
  return values ? { kind: "patch-scene", sceneId, ...values } : null;
}

export function createAppendFogStrokeCommand(
  document: TabletopDocument,
  sceneId: string,
  stroke: FogStroke,
): ReversibleDocumentCommand | null {
  const scene = findScene(document, sceneId);
  if (!scene || scene.fog.strokes.some((item) => item.id === stroke.id)) {
    return null;
  }
  return { kind: "append-fog-stroke", sceneId, stroke, index: scene.fog.strokes.length };
}

export function createAppendDrawStrokeCommand(
  document: TabletopDocument,
  sceneId: string,
  stroke: DrawStroke,
): ReversibleDocumentCommand | null {
  const scene = findScene(document, sceneId);
  if (!scene || scene.drawings.some((item) => item.id === stroke.id)) {
    return null;
  }
  return { kind: "append-draw-stroke", sceneId, stroke, index: scene.drawings.length };
}

export function createStructuralCommand(
  beforeDocument: TabletopDocument,
  afterDocument: TabletopDocument,
): ReversibleDocumentCommand | null {
  const before: Partial<DocumentMetadata> = {};
  const after: Partial<DocumentMetadata> = {};
  let changed = false;
  for (const key of METADATA_KEYS) {
    if (Object.is(beforeDocument[key], afterDocument[key])) {
      continue;
    }
    Object.assign(before, { [key]: beforeDocument[key] });
    Object.assign(after, { [key]: afterDocument[key] });
    changed = true;
  }

  const beforeScenes = new Map(beforeDocument.scenes.map((scene) => [scene.id, scene]));
  const afterScenes = new Map(afterDocument.scenes.map((scene) => [scene.id, scene]));
  const scenes: StructuralSceneChange[] = [];
  for (const sceneId of new Set([...beforeScenes.keys(), ...afterScenes.keys()])) {
    const beforeScene = beforeScenes.get(sceneId) ?? null;
    const afterScene = afterScenes.get(sceneId) ?? null;
    if (beforeScene !== afterScene) {
      scenes.push({ sceneId, before: beforeScene, after: afterScene });
      changed = true;
    }
  }

  const beforeSceneOrder = beforeDocument.scenes.map((scene) => scene.id);
  const afterSceneOrder = afterDocument.scenes.map((scene) => scene.id);
  if (
    beforeSceneOrder.length !== afterSceneOrder.length ||
    beforeSceneOrder.some((sceneId, index) => sceneId !== afterSceneOrder[index])
  ) {
    changed = true;
  }

  return changed
    ? { kind: "structural", before, after, scenes, beforeSceneOrder, afterSceneOrder }
    : null;
}

function patchEntity<T extends { id: string }>(
  entities: T[],
  entityId: string,
  values: Partial<T>,
): T[] {
  const index = entities.findIndex((entity) => entity.id === entityId);
  const current = entities[index];
  if (!current) {
    return entities;
  }
  const next = entities.slice();
  next[index] = { ...current, ...values };
  return next;
}

function insertStroke<T extends { id: string }>(strokes: T[], stroke: T, index: number): T[] {
  if (strokes.some((item) => item.id === stroke.id)) {
    return strokes;
  }
  const next = strokes.slice();
  next.splice(Math.min(index, next.length), 0, stroke);
  return next;
}

function removeStroke<T extends { id: string }>(strokes: T[], strokeId: string): T[] {
  return strokes.some((item) => item.id === strokeId)
    ? strokes.filter((item) => item.id !== strokeId)
    : strokes;
}

function applyStructuralCommand(
  document: TabletopDocument,
  command: StructuralCommand,
  direction: Direction,
): TabletopDocument {
  const metadata = direction === "forward" ? command.after : command.before;
  const order = direction === "forward" ? command.afterSceneOrder : command.beforeSceneOrder;
  const replacements = new Map(
    command.scenes.map((change) => [
      change.sceneId,
      direction === "forward" ? change.after : change.before,
    ]),
  );

  const scenesById = new Map(document.scenes.map((scene) => [scene.id, scene]));
  for (const [sceneId, scene] of replacements) {
    if (scene) {
      scenesById.set(sceneId, scene);
    } else {
      scenesById.delete(sceneId);
    }
  }

  const scenes = order
    .map((sceneId) => scenesById.get(sceneId))
    .filter((scene): scene is TabletopScene => scene !== undefined);
  for (const scene of document.scenes) {
    if (!order.includes(scene.id) && !replacements.has(scene.id)) {
      scenes.push(scene);
    }
  }

  return { ...document, ...metadata, scenes };
}

export function applyDocumentCommand(
  document: TabletopDocument,
  command: ReversibleDocumentCommand,
  direction: Direction = "forward",
): TabletopDocument {
  const forward = direction === "forward";
  switch (command.kind) {
    case "structural":
      return applyStructuralCommand(document, command, direction);
    case "patch-token":
      return updateScene(document, command.sceneId, (scene) => {
        const tokens = patchEntity(
          scene.tokens,
          command.tokenId,
          forward ? command.after : command.before,
        );
        return tokens === scene.tokens ? scene : { ...scene, tokens };
      });
    case "patch-object":
      return updateScene(document, command.sceneId, (scene) => {
        const objects = patchEntity(
          scene.objects,
          command.objectId,
          forward ? command.after : command.before,
        );
        return objects === scene.objects ? scene : { ...scene, objects };
      });
    case "patch-scene":
      return updateScene(document, command.sceneId, (scene) => ({
        ...scene,
        ...(forward ? command.after : command.before),
      }));
    case "append-draw-stroke":
      return updateScene(document, command.sceneId, (scene) => {
        const drawings = forward
          ? insertStroke(scene.drawings, command.stroke, command.index)
          : removeStroke(scene.drawings, command.stroke.id);
        return drawings === scene.drawings ? scene : { ...scene, drawings };
      });
    case "append-fog-stroke":
      return updateScene(document, command.sceneId, (scene) => {
        const strokes = forward
          ? insertStroke(scene.fog.strokes, command.stroke, command.index)
          : removeStroke(scene.fog.strokes, command.stroke.id);
        return strokes === scene.fog.strokes ? scene : { ...scene, fog: { ...scene.fog, strokes } };
      });
  }
}

export function changeSetForCommand(
  before: TabletopDocument,
  after: TabletopDocument,
  command: ReversibleDocumentCommand,
): TabletopChangeSet {
  return command.kind === "structural"
    ? diffTabletopChangeSet(before, after)
    : sceneTabletopChangeSet(command.sceneId);
}

function sceneStructuralCost(scene: TabletopScene | null): number {
  if (!scene) {
    return 1;
  }
  const fogPoints = scene.fog.strokes.reduce((total, stroke) => total + stroke.points.length, 0);
  return (
    1 +
    scene.tokens.length +
    scene.objects.length +
    scene.fog.strokes.length +
    scene.fog.explored.length +
    scene.templates.length +
    scene.doors.length +
    fogPoints
  );
}

function metadataStructuralCost(metadata: Partial<DocumentMetadata>): number {
  return (
    Object.keys(metadata).length +
    (metadata.tokenLibrary?.reduce((total, item) => total + 1 + item.variants.length, 0) ?? 0) +
    (metadata.objectLibrary?.length ?? 0) +
    (metadata.audioLibrary?.length ?? 0)
  );
}

export function documentCommandCost(command: ReversibleDocumentCommand): number {
  if (command.kind === "append-fog-stroke" || command.kind === "append-draw-stroke") {
    return 1 + command.stroke.points.length;
  }
  if (command.kind !== "structural") {
    return 1;
  }
  const sceneCost = command.scenes.reduce(
    (total, change) =>
      total + Math.max(sceneStructuralCost(change.before), sceneStructuralCost(change.after)),
    0,
  );
  return Math.max(
    1,
    Math.max(metadataStructuralCost(command.before), metadataStructuralCost(command.after)) +
      sceneCost,
  );
}

export function trimDocumentCommandHistory(
  history: ReversibleDocumentCommand[],
  maxEntries: number,
  maxStructuralCost: number,
): ReversibleDocumentCommand[] {
  const retained: ReversibleDocumentCommand[] = [];
  let cost = 0;
  for (let index = history.length - 1; index >= 0 && retained.length < maxEntries; index -= 1) {
    const command = history[index];
    if (!command) {
      continue;
    }
    const commandCost = documentCommandCost(command);
    if (retained.length > 0 && cost + commandCost > maxStructuralCost) {
      break;
    }
    cost += commandCost;
    retained.unshift(command);
  }
  return retained;
}
