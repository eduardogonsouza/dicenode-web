import {
  clamp,
  isRecord,
  readBoolean,
  readBoundedNumber,
  readColor,
  readDate,
  readFiniteNumber,
  readOptionalText,
  readText,
  readUniqueId,
  type UnknownRecord,
} from "@/domain/read";
import { createBlankScene, createEmptyInitiative, createInitialDocument } from "./document";
import { normalizeRotation } from "./geometry";
import {
  MAX_AREA_TEMPLATES,
  MAX_AUDIO_LIBRARY_ITEMS,
  MAX_DOORS,
  MAX_DRAWING_STROKES,
  MAX_FOG_STROKES,
  MAX_INITIATIVE_COMBATANTS,
  MAX_INITIATIVE_CONDITIONS,
  MAX_INITIATIVE_ROUND,
  MAX_INITIATIVE_SCORE,
  MAX_LIBRARY_ITEMS,
  MAX_OBJECTS,
  MAX_PLAYLIST_TRACKS,
  MAX_POINTS_PER_STROKE,
  MAX_SCENES,
  MAX_STACK_ORDER,
  MAX_TOKEN_CONDITIONS,
  MAX_TOKEN_HP,
  MAX_TOKEN_IMAGE_VARIANTS,
  MAX_TOKENS,
  MIN_STACK_ORDER,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "./limits";
import { defaultObjectStackOrder } from "./stack";
import type {
  AreaTemplate,
  AreaTemplateShape,
  AudioLibraryItem,
  BackgroundFit,
  BackgroundSettings,
  DoorMarker,
  DrawStroke,
  FogShape,
  FogStroke,
  GridSettings,
  InitiativeItem,
  InitiativeState,
  ObjectEntity,
  ObjectLayer,
  ObjectLibraryItem,
  Point,
  ResourcePool,
  SceneAudio,
  SceneContent,
  SceneFog,
  SceneLighting,
  Segment,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
  TokenFrame,
  TokenLibraryItem,
} from "./types";

const DEFAULT_TOKEN_COLOR = "#ffb02e";
const DEFAULT_TEMPLATE_COLOR = "#9fb4cc";
const DEFAULT_DRAW_COLOR = "#e2483d";
const DEFAULT_DRAW_SIZE = 6;
const MAX_AUDIO_URL_LENGTH = 2_048;

export function normalizeTabletopDocument(input: unknown): TabletopDocument {
  const document = createInitialDocument();
  if (!isRecord(input)) {
    return document;
  }

  const tokenLibrary = normalizeList(
    input.tokenLibrary,
    MAX_LIBRARY_ITEMS,
    normalizeTokenLibraryItem,
  );
  const objectLibrary = normalizeList(
    input.objectLibrary,
    MAX_LIBRARY_ITEMS,
    normalizeObjectLibraryItem,
  );
  const audioLibrary = normalizeList(
    input.audioLibrary,
    MAX_AUDIO_LIBRARY_ITEMS,
    normalizeAudioLibraryItem,
  );

  const sceneIds = new Set<string>();
  const imported = Array.isArray(input.scenes)
    ? input.scenes
        .slice(0, MAX_SCENES)
        .map((scene, index) => normalizeScene(scene, index, sceneIds))
        .filter((scene): scene is TabletopScene => scene !== null)
    : [];
  const candidates = imported.length > 0 ? imported : [legacySceneFromRoot(input)];

  const references = {
    tokenLibrary: new Set(tokenLibrary.map((item) => item.id)),
    objectLibrary: new Set(objectLibrary.map((item) => item.id)),
    audio: new Set(audioLibrary.map((item) => item.id)),
    music: new Set(audioLibrary.filter((item) => item.kind === "music").map((item) => item.id)),
  };
  const scenes = candidates.map((scene) => sanitizeSceneReferences(scene, references));
  const firstScene = scenes[0];
  if (!firstScene) {
    return document;
  }

  const requestedActiveSceneId = readOptionalText(input.activeSceneId);
  const requestedPlayerSceneId = readOptionalText(input.playerSceneId);
  const active = scenes.find((scene) => scene.id === requestedActiveSceneId) ?? firstScene;
  const player = scenes.find((scene) => scene.id === requestedPlayerSceneId);

  return {
    version: 2,
    title: readText(input.title, document.title),
    scenes,
    activeSceneId: active.id,
    playerSceneId: player?.id ?? null,
    tokenLibrary,
    objectLibrary,
    audioLibrary,
    initiative: normalizeInitiative(input.initiative),
    updatedAt: readDate(input.updatedAt, document.updatedAt),
  };
}

function normalizeList<T>(
  input: unknown,
  limit: number,
  normalize: (entry: unknown, index: number, usedIds: Set<string>) => T | null,
): T[] {
  if (!Array.isArray(input)) {
    return [];
  }
  const usedIds = new Set<string>();
  return input
    .slice(0, limit)
    .map((entry, index) => normalize(entry, index, usedIds))
    .filter((entry): entry is T => entry !== null);
}

function normalizeScene(input: unknown, index: number, usedIds: Set<string>): TabletopScene | null {
  if (!isRecord(input)) {
    return null;
  }
  const name = `Cena ${index + 1}`;
  return {
    id: readUniqueId(input.id, `scene-${index + 1}`, usedIds),
    name: readText(input.name, name),
    ...normalizeSceneContent(input, createBlankScene(name)),
  };
}

function legacySceneFromRoot(input: UnknownRecord): TabletopScene {
  const blank = createBlankScene("Cena 1");
  return { ...blank, ...normalizeSceneContent(input, blank) };
}

function normalizeSceneContent(input: UnknownRecord, fallback: SceneContent): SceneContent {
  return {
    world: { width: WORLD_WIDTH, height: WORLD_HEIGHT },
    background: normalizeBackground(input.background, fallback.background),
    grid: normalizeGrid(input.grid, fallback.grid),
    objects: Array.isArray(input.objects)
      ? normalizeList(input.objects, MAX_OBJECTS, normalizeObject)
      : fallback.objects,
    tokens: Array.isArray(input.tokens)
      ? normalizeList(input.tokens, MAX_TOKENS, normalizeToken)
      : fallback.tokens,
    fog: normalizeFog(input.fog, fallback.fog),
    drawings: Array.isArray(input.drawings)
      ? normalizeList(input.drawings, MAX_DRAWING_STROKES, normalizeDrawStroke)
      : fallback.drawings,
    templates: Array.isArray(input.templates)
      ? normalizeList(input.templates, MAX_AREA_TEMPLATES, normalizeTemplate)
      : fallback.templates,
    doors: Array.isArray(input.doors)
      ? normalizeList(input.doors, MAX_DOORS, normalizeDoor)
      : fallback.doors,
    lighting: normalizeLighting(input.lighting, fallback.lighting),
    audio: normalizeSceneAudio(input.audio, fallback.audio),
  };
}

interface LibraryReferences {
  tokenLibrary: Set<string>;
  objectLibrary: Set<string>;
  audio: Set<string>;
  music: Set<string>;
}

function sanitizeSceneReferences(
  scene: TabletopScene,
  references: LibraryReferences,
): TabletopScene {
  const trackId =
    scene.audio.trackId === null || references.audio.has(scene.audio.trackId)
      ? scene.audio.trackId
      : null;
  return {
    ...scene,
    objects: scene.objects.filter((object) => references.objectLibrary.has(object.libraryId)),
    tokens: scene.tokens.map((token) =>
      token.libraryId === null || references.tokenLibrary.has(token.libraryId)
        ? token
        : { ...token, libraryId: null },
    ),
    audio: {
      ...scene.audio,
      trackId,
      playlist: scene.audio.playlist.filter((id) => references.music.has(id)),
    },
  };
}

function normalizeBackground(input: unknown, fallback: BackgroundSettings): BackgroundSettings {
  if (!isRecord(input)) {
    return fallback;
  }
  const imageDataUrl = readImageDataUrl(input.imageDataUrl);
  return {
    color: readColor(input.color, fallback.color),
    imageDataUrl,
    imageName: imageDataUrl === null ? null : readOptionalText(input.imageName),
    fit: readOneOf<BackgroundFit>(input.fit, ["cover", "contain", "stretch"], fallback.fit),
  };
}

function normalizeGrid(input: unknown, fallback: GridSettings): GridSettings {
  if (!isRecord(input)) {
    return fallback;
  }
  return {
    visible: readBoolean(input.visible, fallback.visible),
    size: readBoundedNumber(input.size, fallback.size, 8, 400),
    color: readColor(input.color, fallback.color),
    opacity: readBoundedNumber(input.opacity, fallback.opacity, 0, 1),
    metersPerCell: readBoundedNumber(input.metersPerCell, fallback.metersPerCell, 0.1, 1_000),
  };
}

function normalizeFog(input: unknown, fallback: SceneFog): SceneFog {
  if (!isRecord(input)) {
    return fallback;
  }
  return {
    baseHidden: readBoolean(input.baseHidden, fallback.baseHidden),
    strokes: Array.isArray(input.strokes)
      ? normalizeList(input.strokes, MAX_FOG_STROKES, normalizeFogStroke)
      : fallback.strokes,
    exploration: readBoolean(input.exploration, fallback.exploration),
    explored: Array.isArray(input.explored)
      ? normalizeList(input.explored, MAX_FOG_STROKES, normalizeFogStroke).filter(
          (stroke) => stroke.mode === "reveal",
        )
      : fallback.explored,
  };
}

function normalizeLighting(input: unknown, fallback: SceneLighting): SceneLighting {
  if (!isRecord(input)) {
    return fallback;
  }
  return {
    darkness: readBoundedNumber(input.darkness, fallback.darkness, 0, 1),
    color: readColor(input.color, fallback.color),
  };
}

function normalizeSceneAudio(input: unknown, fallback: SceneAudio): SceneAudio {
  if (!isRecord(input)) {
    return fallback;
  }
  return {
    trackId: readOptionalText(input.trackId),
    volume: readBoundedNumber(input.volume, fallback.volume, 0, 1),
    playlist: readPlaylist(input.playlist),
    shuffle: readBoolean(input.shuffle, fallback.shuffle),
  };
}

function readPlaylist(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  const playlist = new Set<string>();
  for (const entry of input) {
    const trackId = readOptionalText(entry);
    if (trackId !== null) {
      playlist.add(trackId);
    }
    if (playlist.size >= MAX_PLAYLIST_TRACKS) {
      break;
    }
  }
  return [...playlist];
}

function normalizeToken(input: unknown, index: number, usedIds: Set<string>): TokenEntity | null {
  if (!isRecord(input)) {
    return null;
  }
  const imageDataUrl = readImageDataUrl(input.imageDataUrl);
  const token: TokenEntity = {
    id: readUniqueId(input.id, `token-${index + 1}`, usedIds),
    name: readText(input.name, `Token ${index + 1}`),
    x: readBoundedNumber(input.x, WORLD_WIDTH / 2, 0, WORLD_WIDTH),
    y: readBoundedNumber(input.y, WORLD_HEIGHT / 2, 0, WORLD_HEIGHT),
    size: readBoundedNumber(input.size, 80, 12, 600),
    rotation: normalizeRotation(readFiniteNumber(input.rotation, 0)),
    color: readColor(input.color, DEFAULT_TOKEN_COLOR),
    imageDataUrl,
    variants: normalizeTokenImageVariants(imageDataUrl, input.variants),
    visible: readBoolean(input.visible, true),
    locked: readBoolean(input.locked, false),
    opacity: readBoundedNumber(input.opacity, 1, 0.1, 1),
    mirrorX: readBoolean(input.mirrorX, false),
    mirrorY: readBoolean(input.mirrorY, false),
    frame: readTokenFrame(input.frame),
    showLabel: readBoolean(input.showLabel, false),
    libraryId: readOptionalText(input.libraryId),
    stackOrder: readBoundedNumber(input.stackOrder, index, MIN_STACK_ORDER, MAX_STACK_ORDER),
  };

  for (const key of ["hp", "pe", "san", "pd"] as const) {
    const pool = readResourcePool(input[key], MAX_TOKEN_HP);
    if (pool) {
      token[key] = pool;
    }
  }
  if (readBoolean(input.hpHiddenFromPlayers, false)) {
    token.hpHiddenFromPlayers = true;
  }
  const groupId = readOptionalText(input.groupId);
  if (groupId !== null) {
    token.groupId = groupId;
  }
  const creatureId = readOptionalText(input.creatureId);
  if (creatureId !== null) {
    token.creatureId = creatureId;
  }
  const conditions = readConditionIds(input.conditions, MAX_TOKEN_CONDITIONS);
  if (conditions.length > 0) {
    token.conditions = conditions;
  }
  return token;
}

function readResourcePool(input: unknown, limit: number): ResourcePool | null {
  if (!isRecord(input)) {
    return null;
  }
  return {
    current: Math.round(readBoundedNumber(input.current, 0, -limit, limit)),
    max: Math.round(readBoundedNumber(input.max, 0, 0, limit)),
  };
}

function readConditionIds(input: unknown, limit: number): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  const conditions = new Set<string>();
  for (const entry of input) {
    const condition = readOptionalText(entry);
    if (condition !== null) {
      conditions.add(condition);
    }
    if (conditions.size >= limit) {
      break;
    }
  }
  return [...conditions];
}

function normalizeObject(input: unknown, index: number, usedIds: Set<string>): ObjectEntity | null {
  if (!isRecord(input)) {
    return null;
  }
  const libraryId = readOptionalText(input.libraryId);
  if (libraryId === null) {
    return null;
  }
  const layer = readObjectLayer(input.layer);
  return {
    id: readUniqueId(input.id, `object-${index + 1}`, usedIds),
    libraryId,
    name: readText(input.name, `Objeto ${index + 1}`),
    x: readBoundedNumber(input.x, WORLD_WIDTH / 2, 0, WORLD_WIDTH),
    y: readBoundedNumber(input.y, WORLD_HEIGHT / 2, 0, WORLD_HEIGHT),
    width: readBoundedNumber(input.width, 100, 12, WORLD_WIDTH),
    height: readBoundedNumber(input.height, 100, 12, WORLD_HEIGHT),
    rotation: normalizeRotation(readFiniteNumber(input.rotation, 0)),
    visible: readBoolean(input.visible, true),
    locked: readBoolean(input.locked, false),
    opacity: readBoundedNumber(input.opacity, 1, 0.1, 1),
    mirrorX: readBoolean(input.mirrorX, false),
    mirrorY: readBoolean(input.mirrorY, false),
    lockAspectRatio: readBoolean(input.lockAspectRatio, true),
    layer,
    stackOrder: readBoundedNumber(
      input.stackOrder,
      defaultObjectStackOrder(layer, index),
      MIN_STACK_ORDER,
      MAX_STACK_ORDER,
    ),
  };
}

function normalizeFogStroke(input: unknown, index: number, usedIds: Set<string>): FogStroke | null {
  if (!isRecord(input) || (input.mode !== "hide" && input.mode !== "reveal")) {
    return null;
  }
  const points = readPoints(input.points, MAX_POINTS_PER_STROKE);
  const shape = readOneOf<FogShape>(input.shape, ["brush", "rectangle", "ellipse"], "brush");
  if (points.length < (shape === "brush" ? 1 : 2)) {
    return null;
  }
  return {
    id: readUniqueId(input.id, `fog-${index + 1}`, usedIds),
    mode: input.mode,
    shape,
    points,
    size: readBoundedNumber(input.size, 100, 1, 800),
  };
}

function normalizeDrawStroke(
  input: unknown,
  index: number,
  usedIds: Set<string>,
): DrawStroke | null {
  if (!isRecord(input)) {
    return null;
  }
  const points = readPoints(input.points, MAX_POINTS_PER_STROKE);
  if (points.length < 1) {
    return null;
  }
  return {
    id: readUniqueId(input.id, `draw-${index + 1}`, usedIds),
    color: readColor(input.color, DEFAULT_DRAW_COLOR),
    size: readBoundedNumber(input.size, DEFAULT_DRAW_SIZE, 1, 60),
    points,
  };
}

function normalizeTemplate(
  input: unknown,
  index: number,
  usedIds: Set<string>,
): AreaTemplate | null {
  if (!isRecord(input)) {
    return null;
  }
  const points = readSegment(input.points);
  if (!points) {
    return null;
  }
  return {
    id: readUniqueId(input.id, `template-${index + 1}`, usedIds),
    shape: readOneOf<AreaTemplateShape>(
      input.shape,
      ["cone", "circle", "line", "square"],
      "circle",
    ),
    points,
    color: readColor(input.color, DEFAULT_TEMPLATE_COLOR),
    size: readBoundedNumber(input.size, 50, 1, 800),
  };
}

function normalizeDoor(input: unknown, index: number, usedIds: Set<string>): DoorMarker | null {
  if (!isRecord(input)) {
    return null;
  }
  const points = readSegment(input.points);
  if (!points) {
    return null;
  }
  return {
    id: readUniqueId(input.id, `door-${index + 1}`, usedIds),
    points,
    open: readBoolean(input.open, false),
  };
}

function normalizeInitiative(input: unknown): InitiativeState {
  if (!isRecord(input)) {
    return createEmptyInitiative();
  }
  const combatants = normalizeList(
    input.combatants,
    MAX_INITIATIVE_COMBATANTS,
    normalizeInitiativeItem,
  );
  return {
    combatants,
    round: Math.round(readBoundedNumber(input.round, 1, 1, MAX_INITIATIVE_ROUND)),
    currentTurnIndex:
      combatants.length === 0
        ? 0
        : Math.round(readBoundedNumber(input.currentTurnIndex, 0, 0, combatants.length - 1)),
  };
}

function normalizeInitiativeItem(
  input: unknown,
  index: number,
  usedIds: Set<string>,
): InitiativeItem | null {
  if (!isRecord(input)) {
    return null;
  }
  const item: InitiativeItem = {
    id: readUniqueId(input.id, `initiative-${index + 1}`, usedIds),
    name: readText(input.name, `Combatente ${index + 1}`),
    score: Math.round(
      readBoundedNumber(input.score, 0, -MAX_INITIATIVE_SCORE, MAX_INITIATIVE_SCORE),
    ),
  };
  const tokenId = readOptionalText(input.tokenId);
  if (tokenId !== null) {
    item.tokenId = tokenId;
  }
  const color = readOptionalText(input.color);
  if (color !== null) {
    item.color = readColor(color, DEFAULT_TOKEN_COLOR);
  }
  const hp = readResourcePool(input.hp, 9_999);
  if (hp) {
    item.hp = hp;
  }
  const conditions = readConditionIds(input.conditions, MAX_INITIATIVE_CONDITIONS);
  if (conditions.length > 0) {
    item.conditions = conditions;
  }
  return item;
}

function normalizeTokenLibraryItem(
  input: unknown,
  index: number,
  usedIds: Set<string>,
): TokenLibraryItem | null {
  if (!isRecord(input)) {
    return null;
  }
  const imageDataUrl = readImageDataUrl(input.imageDataUrl);
  const creatureId = readOptionalText(input.creatureId);
  return {
    id: readUniqueId(input.id, `library-${index + 1}`, usedIds),
    name: readText(input.name, `Token ${index + 1}`),
    ...(creatureId !== null ? { creatureId } : {}),
    imageDataUrl,
    variants: normalizeTokenImageVariants(imageDataUrl, input.variants),
    color: readColor(input.color, DEFAULT_TOKEN_COLOR),
    frame: readTokenFrame(input.frame),
    opacity: readBoundedNumber(input.opacity, 1, 0.1, 1),
    defaultSize: readBoundedNumber(input.defaultSize, 80, 12, 600),
    rotation: normalizeRotation(readFiniteNumber(input.rotation, 0)),
    mirrorX: readBoolean(input.mirrorX, false),
    mirrorY: readBoolean(input.mirrorY, false),
    showLabel: readBoolean(input.showLabel, false),
  };
}

function normalizeObjectLibraryItem(
  input: unknown,
  index: number,
  usedIds: Set<string>,
): ObjectLibraryItem | null {
  if (!isRecord(input)) {
    return null;
  }
  return {
    id: readUniqueId(input.id, `object-library-${index + 1}`, usedIds),
    name: readText(input.name, `Objeto ${index + 1}`),
    imageDataUrl: readImageDataUrl(input.imageDataUrl),
    defaultWidth: readBoundedNumber(input.defaultWidth, 100, 12, WORLD_WIDTH),
    defaultHeight: readBoundedNumber(input.defaultHeight, 100, 12, WORLD_HEIGHT),
    defaultLayer: readObjectLayer(input.defaultLayer),
    lockAspectRatio: readBoolean(input.lockAspectRatio, true),
  };
}

function normalizeAudioLibraryItem(
  input: unknown,
  index: number,
  usedIds: Set<string>,
): AudioLibraryItem | null {
  if (!isRecord(input)) {
    return null;
  }
  const url = readAudioUrl(input.url);
  const blobId = readOptionalText(input.blobId);
  if (url === null && blobId === null) {
    return null;
  }
  const kind = input.kind === "sfx" ? "sfx" : "music";
  return {
    id: readUniqueId(input.id, `audio-${index + 1}`, usedIds),
    name: readText(input.name, `Áudio ${index + 1}`),
    kind,
    url,
    blobId: url === null ? blobId : null,
    volume: readBoundedNumber(input.volume, 1, 0, 1),
    loop: readBoolean(input.loop, kind === "music"),
  };
}

function readPoint(input: unknown): Point | null {
  if (!isRecord(input)) {
    return null;
  }
  const x = readFiniteNumber(input.x, Number.NaN);
  const y = readFiniteNumber(input.y, Number.NaN);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return { x: clamp(x, 0, WORLD_WIDTH), y: clamp(y, 0, WORLD_HEIGHT) };
}

function readPoints(input: unknown, limit: number): Point[] {
  return Array.isArray(input)
    ? input
        .slice(0, limit)
        .map(readPoint)
        .filter((point): point is Point => point !== null)
    : [];
}

function readSegment(input: unknown): Segment | null {
  const [start, end] = readPoints(input, 2);
  return start && end ? [start, end] : null;
}

function readOneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function readTokenFrame(value: unknown): TokenFrame {
  return readOneOf<TokenFrame>(value, ["circle", "square", "none"], "circle");
}

function readObjectLayer(value: unknown): ObjectLayer {
  return readOneOf<ObjectLayer>(value, ["below-tokens", "above-tokens"], "below-tokens");
}

function readImageDataUrl(value: unknown): string | null {
  return typeof value === "string" && /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(value)
    ? value
    : null;
}

function readAudioUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_AUDIO_URL_LENGTH) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function normalizeTokenImageVariants(imageDataUrl: string | null, value: unknown): string[] {
  const unique = new Set<string>();
  if (Array.isArray(value)) {
    for (const item of value) {
      const variant = readImageDataUrl(typeof item === "string" ? item.trim() : item);
      if (variant !== null) {
        unique.add(variant);
      }
    }
  }
  const variants = [...unique];
  if (imageDataUrl !== null && !unique.has(imageDataUrl)) {
    variants.unshift(imageDataUrl);
  }
  if (variants.length <= MAX_TOKEN_IMAGE_VARIANTS) {
    return variants;
  }
  const kept = variants.slice(0, MAX_TOKEN_IMAGE_VARIANTS);
  if (imageDataUrl !== null && !kept.includes(imageDataUrl)) {
    kept[MAX_TOKEN_IMAGE_VARIANTS - 1] = imageDataUrl;
  }
  return kept;
}
