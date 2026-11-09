import { playerScene } from "@/features/tabletop/model/document";
import { moveEntities } from "@/features/tabletop/model/entities";
import { isStoredImage, mapStrings } from "@/features/tabletop/editor/images";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/features/tabletop/model/limits";
import type { LiveCamera, LiveInitiative, LivePlayer, MoveRequestMessage } from "@/types/live";
import type {
  ReversibleDocumentCommand,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";

const IMAGE_PREFIX = "live-image:";
export const PRESENCE_TIMEOUT_MS = 15_000;

const SHEET_FIELDS = ["creatureId"];
const HEALTH_FIELDS = ["hp", "pe", "san", "pd"];

function forPlayers(token: TokenEntity): Record<string, unknown> {
  const hidden = new Set(
    token.hpHiddenFromPlayers === true ? [...SHEET_FIELDS, ...HEALTH_FIELDS] : SHEET_FIELDS,
  );
  return Object.fromEntries(Object.entries(token).filter(([key]) => !hidden.has(key)));
}

export function liveScene(scene: TabletopScene) {
  const objects = scene.objects.filter((object) => object.visible);
  return {
    ...scene,
    tokens: scene.tokens.filter((token) => token.visible).map(forPlayers),
    objects,
  };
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
  const hidden = new Set(scene.tokens.filter((token) => !token.visible).map((token) => token.id));
  const { combatants, currentTurnIndex, round } = document.initiative;
  const shown = combatants.filter((entry) => !entry.tokenId || !hidden.has(entry.tokenId));
  if (shown.length === 0) {
    return null;
  }
  const current = combatants[currentTurnIndex];
  return {
    round,
    currentId: current && shown.includes(current) ? current.id : null,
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

export function acceptMoveRequest(
  document: TabletopDocument,
  request: MoveRequestMessage,
  from: string | null,
  allowed: boolean,
): ReversibleDocumentCommand | null {
  const scene = playerScene(document);
  const token = scene.tokens.find((entry) => entry.id === request.tokenId);
  if (!allowed || !from || scene.id !== request.sceneId || !token) {
    return null;
  }
  if (!token.visible || token.locked || token.ownerId !== from) {
    return null;
  }
  return moveEntities(document, scene.id, [
    { kind: "token", id: token.id, x: request.x, y: request.y },
  ]);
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
