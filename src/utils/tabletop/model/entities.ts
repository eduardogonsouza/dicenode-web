import { clamp } from "@/utils/schema";
import {
  clampGroupDelta,
  clampToWorld,
  normalizeRotation,
  tokenHeight,
  uniqueName,
} from "./geometry";
import { patchScene } from "./operations";
import {
  MAX_MAP_TEXT,
  SHAPE_LIBRARY_ID,
  STAMP_LIBRARY_ID,
  TEXT_LIBRARY_ID,
  tabletopObject,
  token as tokenSchema,
} from "@/utils/tabletop/model/schema";
import { getTabletopStackEntries } from "./stack";
import { withDying } from "./dying";
import type {
  EntityRef,
  ObjectEntity,
  ObjectLibraryItem,
  Point,
  ReversibleDocumentCommand,
  ShapeKind,
  TabletopDocument,
  TabletopScene,
  TokenBar,
  TokenEntity,
  TokenLibraryItem,
} from "@/types/tabletop";

type SharedFlags = Partial<Pick<TokenEntity, "visible" | "locked" | "mirrorX" | "mirrorY">>;

export type EntityMove = EntityRef & Point;

function idsOf(refs: readonly EntityRef[], kind: EntityRef["kind"]) {
  return new Set(refs.filter((ref) => ref.kind === kind).map((ref) => ref.id));
}

export function moveEntities(
  document: TabletopDocument,
  sceneId: string,
  moves: EntityMove[],
): ReversibleDocumentCommand | null {
  const targets = new Map(moves.map((move) => [`${move.kind}:${move.id}`, clampToWorld(move)]));
  const relocate = <T extends { id: string; x: number; y: number }>(kind: string, entity: T) => {
    const target = targets.get(`${kind}:${entity.id}`);
    return target && (target.x !== entity.x || target.y !== entity.y)
      ? { ...entity, ...target }
      : entity;
  };
  return patchScene(document, sceneId, (scene) => {
    const tokens = scene.tokens.map((entity) => relocate("token", entity));
    const objects = scene.objects.map((entity) => relocate("object", entity));
    const changed =
      tokens.some((entity, index) => entity !== scene.tokens[index]) ||
      objects.some((entity, index) => entity !== scene.objects[index]);
    return changed ? { tokens, objects } : {};
  });
}

function entitiesOf(scene: TabletopScene, refs: readonly EntityRef[]): CopiedEntity[] {
  const tokenIds = idsOf(refs, "token");
  const objectIds = idsOf(refs, "object");
  return [
    ...scene.tokens
      .filter((entity) => tokenIds.has(entity.id))
      .map((entity) => ({ kind: "token" as const, entity })),
    ...scene.objects
      .filter((entity) => objectIds.has(entity.id))
      .map((entity) => ({ kind: "object" as const, entity })),
  ];
}

export function shiftEntities(
  document: TabletopDocument,
  sceneId: string,
  refs: readonly EntityRef[],
  delta: Point,
): ReversibleDocumentCommand | null {
  const scene = document.scenes.find((entry) => entry.id === sceneId);
  const moving = scene ? entitiesOf(scene, refs).filter(({ entity }) => !entity.locked) : [];
  const shift = clampGroupDelta(
    moving.map(({ entity }) => entity),
    delta,
  );
  return moveEntities(
    document,
    sceneId,
    moving.map(({ kind, entity }) => ({
      kind,
      id: entity.id,
      x: entity.x + shift.x,
      y: entity.y + shift.y,
    })),
  );
}

export function setEntityFlags(
  document: TabletopDocument,
  sceneId: string,
  refs: EntityRef[],
  flags: SharedFlags,
): ReversibleDocumentCommand | null {
  const tokenIds = idsOf(refs, "token");
  const objectIds = idsOf(refs, "object");
  return patchScene(document, sceneId, (scene) => ({
    tokens: scene.tokens.map((entity) =>
      tokenIds.has(entity.id) ? { ...entity, ...flags } : entity,
    ),
    objects: scene.objects.map((entity) =>
      objectIds.has(entity.id) ? { ...entity, ...flags } : entity,
    ),
  }));
}

export type CopiedEntity =
  { kind: "token"; entity: TokenEntity } | { kind: "object"; entity: ObjectEntity };

export function pasteEntities(
  document: TabletopDocument,
  sceneId: string,
  copied: readonly CopiedEntity[],
  at: Point,
  newIds: readonly string[],
): ReversibleDocumentCommand | null {
  const center = {
    x: copied.reduce((sum, item) => sum + item.entity.x, 0) / Math.max(1, copied.length),
    y: copied.reduce((sum, item) => sum + item.entity.y, 0) / Math.max(1, copied.length),
  };
  const shift = clampGroupDelta(
    copied.map((item) => item.entity),
    { x: at.x - center.x, y: at.y - center.y },
  );
  const shifted = (entity: Point) => ({ x: entity.x + shift.x, y: entity.y + shift.y });
  const oldGroups = copied.map((item) => item.entity.groupId);
  const newGroup = (groupId: string | undefined) => {
    const first = oldGroups.indexOf(groupId);
    const shared = groupId !== undefined && oldGroups.lastIndexOf(groupId) !== first;
    return shared ? `group-${newIds[first] ?? ""}` : undefined;
  };
  return patchScene(document, sceneId, (scene) => {
    const tokens = [...scene.tokens];
    const objects = [...scene.objects];
    copied.forEach((item, index) => {
      const placed = {
        id: newIds[index] ?? "",
        groupId: newGroup(item.entity.groupId),
        stackOrder: undefined,
        ...shifted(item.entity),
      };
      if (item.kind === "token") {
        const name = uniqueName(
          item.entity.name,
          tokens.map((entity) => entity.name),
        );
        tokens.push({ ...item.entity, ...placed, name });
      } else {
        const name = uniqueName(
          item.entity.name,
          objects.map((entity) => entity.name),
        );
        objects.push({ ...item.entity, ...placed, name });
      }
    });
    return { tokens, objects };
  });
}

export function rotateEntities(
  document: TabletopDocument,
  sceneId: string,
  refs: EntityRef[],
  degrees: number,
): ReversibleDocumentCommand | null {
  const tokenIds = idsOf(refs, "token");
  const objectIds = idsOf(refs, "object");
  const turn = <T extends { id: string; locked: boolean; rotation: number }>(
    ids: Set<string>,
    entity: T,
  ) =>
    ids.has(entity.id) && !entity.locked
      ? { ...entity, rotation: normalizeRotation(entity.rotation + degrees) }
      : entity;
  return patchScene(document, sceneId, (scene) => ({
    tokens: scene.tokens.map((entity) => turn(tokenIds, entity)),
    objects: scene.objects.map((entity) => turn(objectIds, entity)),
  }));
}

export function toggleTokenLabels(
  document: TabletopDocument,
  sceneId: string,
  refs: EntityRef[],
): ReversibleDocumentCommand | null {
  const tokenIds = idsOf(refs, "token");
  return patchScene(document, sceneId, (scene) => {
    const chosen = scene.tokens.filter((entity) => tokenIds.has(entity.id));
    if (chosen.length === 0) {
      return {};
    }
    const showLabel = chosen.some((entity) => !entity.showLabel);
    return {
      tokens: scene.tokens.map((entity) =>
        tokenIds.has(entity.id) ? { ...entity, showLabel } : entity,
      ),
    };
  });
}

export type Alignment = "left" | "centerX" | "right" | "top" | "centerY" | "bottom";

interface Placed {
  ref: EntityRef;
  x: number;
  y: number;
  half: Point;
}

function placedOf(scene: TabletopScene, refs: EntityRef[]): Placed[] {
  return refs.flatMap((ref): Placed[] => {
    const entity =
      ref.kind === "token"
        ? scene.tokens.find((token) => token.id === ref.id)
        : scene.objects.find((object) => object.id === ref.id);
    if (!entity || entity.locked) {
      return [];
    }
    const half =
      "size" in entity
        ? { x: entity.size / 2, y: tokenHeight(entity) / 2 }
        : { x: entity.width / 2, y: entity.height / 2 };
    return [{ ref, x: entity.x, y: entity.y, half }];
  });
}

function alignedMove(items: Placed[], alignment: Alignment): EntityMove[] {
  const horizontal = alignment === "left" || alignment === "centerX" || alignment === "right";
  const axis = horizontal ? "x" : "y";
  const lows = items.map((item) => item[axis] - item.half[axis]);
  const highs = items.map((item) => item[axis] + item.half[axis]);
  const [low, high] = [Math.min(...lows), Math.max(...highs)];
  return items.map((item) => {
    const target =
      alignment === "left" || alignment === "top"
        ? low + item.half[axis]
        : alignment === "right" || alignment === "bottom"
          ? high - item.half[axis]
          : (low + high) / 2;
    return { ...item.ref, x: item.x, y: item.y, [axis]: target };
  });
}

export function alignEntities(
  document: TabletopDocument,
  sceneId: string,
  refs: EntityRef[],
  alignment: Alignment,
): ReversibleDocumentCommand | null {
  const scene = document.scenes.find((entry) => entry.id === sceneId);
  const items = scene ? placedOf(scene, refs) : [];
  return items.length < 2 ? null : moveEntities(document, sceneId, alignedMove(items, alignment));
}

export function distributeEntities(
  document: TabletopDocument,
  sceneId: string,
  refs: EntityRef[],
  axis: "x" | "y",
): ReversibleDocumentCommand | null {
  const scene = document.scenes.find((entry) => entry.id === sceneId);
  const items = (scene ? placedOf(scene, refs) : []).sort((a, b) => a[axis] - b[axis]);
  const first = items[0];
  const last = items[items.length - 1];
  if (items.length < 3 || !first || !last) {
    return null;
  }
  const occupied = items.reduce((sum, item) => sum + item.half[axis] * 2, 0);
  const span = last[axis] + last.half[axis] - (first[axis] - first.half[axis]);
  const gap = (span - occupied) / (items.length - 1);
  let cursor = first[axis] - first.half[axis];
  const moves = items.map((item) => {
    const center = cursor + item.half[axis];
    cursor += item.half[axis] * 2 + gap;
    return { ...item.ref, x: item.x, y: item.y, [axis]: center };
  });
  return moveEntities(document, sceneId, moves);
}

export function lockedAmong(scene: TabletopScene, refs: readonly EntityRef[]): EntityRef[] {
  return entitiesOf(scene, refs)
    .filter(({ entity }) => entity.locked)
    .map(({ kind, entity }) => ({ kind, id: entity.id }));
}

export function removeEntities(
  document: TabletopDocument,
  sceneId: string,
  refs: readonly EntityRef[],
): ReversibleDocumentCommand | null {
  const tokenIds = idsOf(refs, "token");
  const objectIds = idsOf(refs, "object");
  return patchScene(document, sceneId, (scene) => {
    const tokens = scene.tokens.filter((entity) => entity.locked || !tokenIds.has(entity.id));
    const objects = scene.objects.filter((entity) => entity.locked || !objectIds.has(entity.id));
    return tokens.length === scene.tokens.length && objects.length === scene.objects.length
      ? {}
      : { tokens, objects };
  });
}

function damaged(
  entity: TokenEntity,
  hp: NonNullable<TokenEntity["hp"]>,
  amount: number,
  autoDying: boolean,
): Partial<TokenEntity> {
  const patch = { hp: { ...hp, current: clamp(hp.current - amount, -hp.max, hp.max) } };
  return autoDying ? withDying(entity, patch) : patch;
}

function damagedBars([first, ...others]: TokenBar[], amount: number): TokenBar[] {
  return first
    ? [{ ...first, current: clamp(first.current - amount, 0, first.max) }, ...others]
    : [];
}

export function applyDamage(
  document: TabletopDocument,
  sceneId: string,
  tokenIds: string[],
  amount: number,
): ReversibleDocumentCommand | null {
  return applyDamages(document, sceneId, new Map(tokenIds.map((id) => [id, amount])));
}

export function applyDamages(
  document: TabletopDocument,
  sceneId: string,
  amounts: ReadonlyMap<string, number>,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => ({
    tokens: scene.tokens.map((entity) => {
      const amount = amounts.get(entity.id);
      if (amount !== undefined && entity.bars && !entity.characterId) {
        return { ...entity, bars: damagedBars(entity.bars, amount) };
      }
      return amount !== undefined && entity.hp && !entity.characterId
        ? { ...entity, ...damaged(entity, entity.hp, amount, document.options.autoDying) }
        : entity;
    }),
  }));
}

export function duplicateToken(
  document: TabletopDocument,
  sceneId: string,
  tokenId: string,
  copyId: string,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const source = scene.tokens.find((entity) => entity.id === tokenId);
    if (!source) {
      return {};
    }
    const copy: TokenEntity = {
      ...source,
      id: copyId,
      name: uniqueName(
        source.name,
        scene.tokens.map((entity) => entity.name),
      ),
      stackOrder: undefined,
      groupId: undefined,
      ...clampToWorld({ x: source.x + scene.grid.size, y: source.y }),
    };
    return { tokens: [...scene.tokens, copy] };
  });
}

export function placeLibraryToken(
  document: TabletopDocument,
  sceneId: string,
  item: TokenLibraryItem,
  point: Point,
  tokenId: string,
  init: Partial<TokenEntity> = {},
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const created = tokenSchema.parse({
      ...init,
      id: tokenId,
      name: uniqueName(
        item.name,
        scene.tokens.map((entity) => entity.name),
      ),
      ...clampToWorld(point),
      ...libraryTokenFields(item),
    });
    return { tokens: [...scene.tokens, created] };
  });
}

function libraryTokenFields(item: TokenLibraryItem) {
  return {
    size: item.defaultSize,
    rotation: item.rotation,
    color: item.color,
    variantId: item.defaultVariantId,
    opacity: item.opacity,
    mirrorX: item.mirrorX,
    mirrorY: item.mirrorY,
    frame: item.frame,
    showLabel: item.showLabel,
    libraryId: item.id,
    creatureId: item.creatureId,
  };
}

function freeCells(center: Point, cell: number, taken: readonly Point[], count: number): Point[] {
  const found: Point[] = [];
  const occupied = (point: Point) =>
    [...taken, ...found].some(
      (other) => Math.hypot(other.x - point.x, other.y - point.y) < cell / 2,
    );
  for (let ring = 0; found.length < count && ring < 50; ring += 1) {
    for (let dy = -ring; dy <= ring && found.length < count; dy += 1) {
      for (let dx = -ring; dx <= ring && found.length < count; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) {
          continue;
        }
        const point = clampToWorld({ x: center.x + dx * cell, y: center.y + dy * cell });
        if (!occupied(point)) {
          found.push(point);
        }
      }
    }
  }
  return found;
}

export function placeLibraryTokens(
  document: TabletopDocument,
  sceneId: string,
  item: TokenLibraryItem,
  center: Point,
  tokenIds: readonly string[],
  init: Partial<TokenEntity> = {},
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const cell = Math.max(scene.grid.size, item.defaultSize);
    const spots = freeCells(center, cell, scene.tokens, tokenIds.length);
    const names = scene.tokens.map((entity) => entity.name);
    const created = spots.map((spot, index) => {
      const name = uniqueName(`${item.name} ${index + 1}`, names);
      names.push(name);
      return tokenSchema.parse({
        ...init,
        id: tokenIds[index],
        name,
        ...spot,
        ...libraryTokenFields(item),
        showLabel: true,
      });
    });
    return { tokens: [...scene.tokens, ...created] };
  });
}

export function placeObject(
  document: TabletopDocument,
  sceneId: string,
  item: ObjectLibraryItem,
  point: Point,
  objectId: string,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const created: ObjectEntity = tabletopObject.parse({
      id: objectId,
      libraryId: item.id,
      name: uniqueName(
        item.name,
        scene.objects.map((entity) => entity.name),
      ),
      ...clampToWorld(point),
      width: item.defaultWidth,
      height: item.defaultHeight,
      layer: item.defaultLayer,
      lockAspectRatio: item.lockAspectRatio,
    });
    return { objects: [...scene.objects, created] };
  });
}

interface StampChoice {
  icon: string;
  label: string;
  color: string;
}

export function placeStamp(
  document: TabletopDocument,
  sceneId: string,
  stamp: StampChoice,
  point: Point,
  objectId: string,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const created: ObjectEntity = tabletopObject.parse({
      id: objectId,
      libraryId: STAMP_LIBRARY_ID,
      name: uniqueName(
        `Marca: ${stamp.label}`,
        scene.objects.map((entity) => entity.name),
      ),
      ...clampToWorld(point),
      width: scene.grid.size,
      height: scene.grid.size,
      layer: "above-tokens",
      icon: stamp.icon,
      color: stamp.color,
    });
    return { objects: [...scene.objects, created] };
  });
}

interface TextChoice {
  text: string;
  size: number;
  color: string;
}

const SHAPE_LINE_HEIGHT = 24;

const SHAPE_NAMES: Record<ShapeKind, string> = {
  rectangle: "Retângulo",
  ellipse: "Círculo",
  arrow: "Seta",
  line: "Linha",
};

export function addObject(
  document: TabletopDocument,
  sceneId: string,
  object: ObjectEntity,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const name = uniqueName(
      object.name,
      scene.objects.map((entity) => entity.name),
    );
    return { objects: [...scene.objects, { ...object, name }] };
  });
}

export function placeText(
  document: TabletopDocument,
  sceneId: string,
  choice: TextChoice,
  point: Point,
  objectId: string,
): ReversibleDocumentCommand | null {
  const text = choice.text.trim().slice(0, MAX_MAP_TEXT);
  if (!text) {
    return null;
  }
  return addObject(
    document,
    sceneId,
    tabletopObject.parse({
      id: objectId,
      libraryId: TEXT_LIBRARY_ID,
      name: `Texto: ${text.slice(0, 30)}`,
      ...clampToWorld(point),
      width: Math.max(12, text.length * choice.size * 0.62),
      height: Math.max(12, choice.size * 1.3),
      layer: "above-tokens",
      lockAspectRatio: true,
      text,
      color: choice.color,
    }),
  );
}

export function shapeObject(
  shape: ShapeKind,
  from: Point,
  to: Point,
  paint: { color: string; fill: boolean },
  objectId: string,
): ObjectEntity {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const center = clampToWorld({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  const straight = shape === "arrow" || shape === "line";
  return tabletopObject.parse({
    id: objectId,
    libraryId: SHAPE_LIBRARY_ID,
    name: `Forma: ${SHAPE_NAMES[shape]}`,
    ...center,
    width: Math.max(12, straight ? Math.hypot(dx, dy) : Math.abs(dx)),
    height: straight ? SHAPE_LINE_HEIGHT : Math.max(12, Math.abs(dy)),
    rotation: straight ? (Math.atan2(dy, dx) * 180) / Math.PI : 0,
    layer: "below-tokens",
    lockAspectRatio: false,
    shape,
    color: paint.color,
    fill: paint.fill,
  });
}

export function restack(
  document: TabletopDocument,
  sceneId: string,
  ref: EntityRef,
  direction: 1 | -1,
): ReversibleDocumentCommand | null {
  return patchScene(document, sceneId, (scene) => {
    const entries = getTabletopStackEntries(scene);
    const index = entries.findIndex(
      (entry) => entry.kind === ref.kind && entry.entity.id === ref.id,
    );
    const neighbour = index + direction;
    if (index < 0 || neighbour < 0 || neighbour >= entries.length) {
      return {};
    }
    const order = new Map(
      entries.map((entry, position) => [`${entry.kind}:${entry.entity.id}`, position]),
    );
    const current = entries[index];
    const other = entries[neighbour];
    if (current && other) {
      order.set(`${current.kind}:${current.entity.id}`, neighbour);
      order.set(`${other.kind}:${other.entity.id}`, index);
    }
    return {
      tokens: scene.tokens.map((entity) => ({
        ...entity,
        stackOrder: order.get(`token:${entity.id}`),
      })),
      objects: scene.objects.map((entity) => ({
        ...entity,
        stackOrder: order.get(`object:${entity.id}`),
      })),
    };
  });
}
