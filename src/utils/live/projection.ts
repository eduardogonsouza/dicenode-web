import { resolveTokenImage } from "@/utils/tabletop/model/tokenVariants";
import { framing } from "@/utils/tabletop/model/schema";
import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import { playerScene } from "@/utils/tabletop/model/document";
import { moveEntities } from "@/utils/tabletop/model/entities";
import { isStoredImage, mapStrings } from "@/utils/tabletop/editor/images";
import { MAX_TOKEN_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { addDrawStroke } from "@/utils/tabletop/model/operations";
import { clampToWorld } from "@/utils/tabletop/model/geometry";
import { createId } from "@/utils/id";

export const MIN_TOKEN_SIZE = 12;

export function clampTokenSize(size: number): number {
  return Math.min(MAX_TOKEN_SIZE, Math.max(MIN_TOKEN_SIZE, size));
}
export const PLAYER_STROKE_SIZE = 6;
import { NO_SHEETS, poolOf, sheetOf, shownPools } from "@/utils/tabletop/model/linkedVitals";
import type { LinkedSheets } from "@/types/editor";
import type {
  DrawRequestMessage,
  LiveCamera,
  LiveClock,
  LiveInitiative,
  LiveResource,
  LiveSoundtrack,
  LivePlayer,
  DragMessage,
  TokenPatchMessage,
} from "@/types/live";
import type {
  ReversibleDocumentCommand,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";

type ConditionName = (id: string) => string;

const IMAGE_PREFIX = "live-image:";
export const PRESENCE_TIMEOUT_MS = 15_000;

const HEALTH_FIELDS = ["hp", "pe", "san", "pd"];
const LINKED_FIELDS = [...HEALTH_FIELDS, "conditions"];

function sheetFields(
  token: TokenEntity,
  linked: LinkedSheets,
  conditionName: ConditionName,
): Record<string, unknown> {
  const sheet = sheetOf(token, linked);
  if (!sheet) {
    return {};
  }
  const pools = token.hpHiddenFromPlayers === true ? [] : shownPools(sheet);
  return {
    ...Object.fromEntries(pools.map((key) => [key, poolOf(token, linked, key)])),
    conditions: sheet.data.conditions.map(conditionName),
  };
}

type TokenSources = Pick<TabletopDocument, "tokenLibrary" | "images">;

function liveTokenImage(token: TokenEntity, sources: TokenSources | undefined) {
  const resolved = sources ? resolveTokenImage(sources, token) : null;
  const src = resolved && sources?.images[resolved.imageId];
  return resolved && src ? { src, framing: resolved.framing } : null;
}

function forPlayers(
  token: TokenEntity,
  linked: LinkedSheets,
  conditionName: ConditionName,
  sources: TokenSources | undefined,
): Record<string, unknown> {
  const hidden = new Set([
    "creatureId",
    "libraryId",
    "variantId",
    ...(token.characterId ? LINKED_FIELDS : []),
    ...(token.hpHiddenFromPlayers === true ? HEALTH_FIELDS : []),
  ]);
  const own = {
    ...Object.fromEntries(Object.entries(token).filter(([key]) => !hidden.has(key))),
    image: liveTokenImage(token, sources),
  };
  return token.characterId ? { ...own, ...sheetFields(token, linked, conditionName) } : own;
}

export function playerView(scene: TabletopScene): TabletopScene {
  return {
    ...scene,
    tokens: scene.tokens.filter((token) => token.visible),
    objects: scene.objects.filter((object) => object.visible),
    drawings: scene.drawings.filter((stroke) => !stroke.masterOnly),
    templates: scene.templates.filter((template) => !template.trigger),
    doors: scene.doors.filter((door) => !door.secret),
    grid: { ...scene.grid, visible: scene.grid.playersVisible ?? scene.grid.visible },
    notes: "",
    folder: undefined,
  };
}

export function liveScene(
  scene: TabletopScene,
  linked: LinkedSheets = NO_SHEETS,
  conditionName: ConditionName = (id) => id,
  sources?: TokenSources,
) {
  const shown = playerView(scene);
  return {
    ...shown,
    tokens: shown.tokens.map((token) => forPlayers(token, linked, conditionName, sources)),
  };
}

export function liveSoundtrack(
  document: TabletopDocument,
  scene: TabletopScene,
): LiveSoundtrack | null {
  const item = document.audioLibrary.find((entry) => entry.id === scene.audio.trackId);
  return item
    ? { id: item.id, url: item.url, volume: scene.audio.volume * item.volume, loop: item.loop }
    : null;
}

export function liveClocks(document: TabletopDocument): LiveClock[] {
  return document.clocks
    .filter((clock) => clock.visible)
    .map(({ id, name, segments, filled }) => ({ id, name, segments, filled }));
}

export function liveResources(document: TabletopDocument): LiveResource[] {
  return document.resources
    .filter((resource) => resource.visible)
    .map(({ id, name, value }) => ({ id, name, value }));
}

export function acceptPlayerStroke(
  document: TabletopDocument,
  request: DrawRequestMessage,
  from: string | null,
  allowed: boolean,
): ReversibleDocumentCommand | null {
  const scene = playerScene(document);
  if (!allowed || !from || scene.id !== request.sceneId) {
    return null;
  }
  return addDrawStroke(document, scene.id, {
    id: createId("draw"),
    color: request.color,
    size: PLAYER_STROKE_SIZE,
    points: request.points.map(clampToWorld),
    playerId: from,
  });
}

export function liveObjectImages(
  document: TabletopDocument,
  scene: TabletopScene,
): Record<string, string | null> {
  const used = new Set(scene.objects.filter((object) => object.visible).map((o) => o.libraryId));
  return Object.fromEntries(
    document.objectLibrary
      .filter((item) => used.has(item.id))
      .map((item) => [item.id, item.imageDataUrl]),
  );
}

export function liveInitiative(
  document: TabletopDocument,
  scene: TabletopScene,
): LiveInitiative | null {
  const hidden = new Set(
    document.scenes.flatMap((item) =>
      (item.id === scene.id ? scene : item).tokens
        .filter((token) => !token.visible)
        .map((token) => token.id),
    ),
  );
  const { combatants, currentTurnIndex, round } = document.initiative;
  const shown = combatants.filter((entry) => !entry.tokenId || !hidden.has(entry.tokenId));
  if (shown.length === 0) {
    return null;
  }
  const current = combatants[currentTurnIndex];
  const hiddenTurn = current && !shown.includes(current);
  return {
    round,
    currentId: current && !hiddenTurn ? current.id : null,
    ...(hiddenTurn && document.initiative.announceHiddenTurns
      ? { announceHiddenTurn: true as const }
      : {}),
    combatants: shown.map((entry) => ({
      id: entry.id,
      name: entry.name,
      tokenId: entry.tokenId ?? null,
      color: entry.color ?? null,
    })),
  };
}

export function packImages(value: unknown, keyOf: (image: string) => string | undefined) {
  return mapStrings(value, (text) => {
    const key = isStoredImage(text) ? keyOf(text) : undefined;
    return key ? `${IMAGE_PREFIX}${key}` : text;
  });
}

export function packedKeyOf(value: unknown): string | null {
  return typeof value === "string" && value.startsWith(IMAGE_PREFIX)
    ? value.slice(IMAGE_PREFIX.length)
    : null;
}

export function packedKeys(value: unknown): string[] {
  const keys = new Set<string>();
  mapStrings(value, (text) => {
    if (text.startsWith(IMAGE_PREFIX)) {
      keys.add(text.slice(IMAGE_PREFIX.length));
    }
    return text;
  });
  return [...keys];
}

export function unpackImages(value: unknown, imageOf: (key: string) => string | undefined) {
  return mapStrings(value, (text) =>
    text.startsWith(IMAGE_PREFIX) ? (imageOf(text.slice(IMAGE_PREFIX.length)) ?? "") : text,
  );
}

export function liveMoveTarget(
  document: TabletopDocument,
  request: DragMessage,
  from: string | null,
  allowed: boolean,
) {
  const scene = playerScene(document);
  const token = scene.tokens.find((entry) => entry.id === request.tokenId);
  if (!allowed || !from || scene.id !== request.sceneId || !token) {
    return null;
  }
  if (!token.visible || token.locked || token.ownerId !== from) {
    return null;
  }
  return { scene, token };
}

export function acceptMoveRequest(
  document: TabletopDocument,
  request: DragMessage,
  from: string | null,
  allowed: boolean,
): ReversibleDocumentCommand | null {
  const target = liveMoveTarget(document, request, from, allowed);
  if (!target) return null;
  const { scene, token } = target;
  return moveEntities(document, scene.id, [
    { kind: "token", id: token.id, x: request.x, y: request.y },
  ]);
}

export function playerTokenPatch(
  document: TabletopDocument,
  request: TokenPatchMessage,
  from: string | null,
  allowed: boolean,
): ReversibleDocumentCommand | null {
  const scene = playerScene(document);
  const token = scene.tokens.find((entry) => entry.id === request.tokenId);
  if (!allowed || !from || !token || scene.id !== request.sceneId) return null;
  if (!token.visible || token.ownerId !== from) return null;

  const patch: Partial<TokenEntity> = {};
  if (request.pool && request.delta) {
    const pool = token[request.pool];
    if (pool && !token.characterId && token.hpHiddenFromPlayers !== true) {
      patch[request.pool] = {
        ...pool,
        current: Math.min(pool.max, Math.max(-pool.max, pool.current + request.delta)),
      };
    }
  }
  if (request.sizeDelta && !token.locked) {
    patch.size = clampTokenSize(token.size + request.sizeDelta);
    if (token.height) {
      patch.height = clampTokenSize((token.height * patch.size) / token.size);
    }
  }
  return Object.keys(patch).length > 0
    ? createPatchTokenCommand(document, scene.id, token.id, patch)
    : null;
}

export function visibleWorld(rect: LiveCamera): LiveCamera | null {
  const left = Math.max(0, rect.x);
  const top = Math.max(0, rect.y);
  const right = Math.min(WORLD_WIDTH, rect.x + rect.width);
  const bottom = Math.min(WORLD_HEIGHT, rect.y + rect.height);
  return right > left && bottom > top
    ? { x: left, y: top, width: right - left, height: bottom - top }
    : null;
}

export function presentPlayers(players: LivePlayer[], now: number): LivePlayer[] {
  return players.filter((player) => now - player.seenAt < PRESENCE_TIMEOUT_MS);
}

export function liveTokenImages(scene: unknown): Map<string, TokenImage> {
  const found = new Map<string, TokenImage>();
  const tokens = (scene as { tokens?: unknown }).tokens;
  for (const entry of Array.isArray(tokens) ? tokens : []) {
    const token = entry as { id?: unknown; image?: { src?: unknown; framing?: unknown } | null };
    if (typeof token.id === "string" && typeof token.image?.src === "string") {
      found.set(token.id, { href: token.image.src, framing: framing.parse(token.image.framing) });
    }
  }
  return found;
}
