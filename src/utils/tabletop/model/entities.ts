import { clamp } from "@/utils/schema";
import { clampToWorld, uniqueName } from "./geometry";
import { patchScene } from "./operations";
import {
  STAMP_LIBRARY_ID,
  tabletopObject,
  token as tokenSchema,
} from "@/utils/tabletop/model/schema";
import { getTabletopStackEntries } from "./stack";
import type {
  EntityRef,
  ObjectEntity,
  ObjectLibraryItem,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
  TokenEntity,
  TokenLibraryItem,
} from "@/types/tabletop";

type SharedFlags = Partial<Pick<TokenEntity, "visible" | "locked">>;

export type EntityMove = EntityRef & Point;

function idsOf(refs: EntityRef[], kind: EntityRef["kind"]) {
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

export function removeEntities(
  document: TabletopDocument,
  sceneId: string,
  refs: EntityRef[],
): ReversibleDocumentCommand | null {
  const tokenIds = idsOf(refs, "token");
  const objectIds = idsOf(refs, "object");
  return patchScene(document, sceneId, (scene) => {
    const tokens = scene.tokens.filter((entity) => !tokenIds.has(entity.id));
    const objects = scene.objects.filter((entity) => !objectIds.has(entity.id));
    return tokens.length === scene.tokens.length && objects.length === scene.objects.length
      ? {}
      : { tokens, objects };
  });
}

export function applyDamage(
  document: TabletopDocument,
  sceneId: string,
  tokenIds: string[],
  amount: number,
): ReversibleDocumentCommand | null {
  const targets = new Set(tokenIds);
  return patchScene(document, sceneId, (scene) => ({
    tokens: scene.tokens.map((entity) =>
      targets.has(entity.id) && entity.hp && !entity.characterId
        ? {
            ...entity,
            hp: {
              ...entity.hp,
              current: clamp(entity.hp.current - amount, -entity.hp.max, entity.hp.max),
            },
          }
        : entity,
    ),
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
      size: item.defaultSize,
      rotation: item.rotation,
      color: item.color,
      imageDataUrl: item.imageDataUrl,
      variants: item.variants,
      opacity: item.opacity,
      mirrorX: item.mirrorX,
      mirrorY: item.mirrorY,
      frame: item.frame,
      showLabel: item.showLabel,
      libraryId: item.id,
      creatureId: item.creatureId,
    });
    return { tokens: [...scene.tokens, created] };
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
