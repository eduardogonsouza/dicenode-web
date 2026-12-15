import { z } from "zod";
import { createId } from "@/utils/id";
import {
  asObject,
  clamp,
  color,
  flag,
  integer,
  list,
  number,
  optionalText,
  requiredText,
  text,
  uniqueStrings,
  withDefaults,
} from "@/utils/schema";
import { normalizeRotation } from "@/utils/tabletop/model/geometry";
import * as limits from "@/utils/tabletop/model/limits";
import type { Libraries, TabletopDocument, TabletopScene } from "@/types/tabletop";

const { WORLD_WIDTH, WORLD_HEIGHT } = limits;
const DEFAULT_TOKEN_COLOR = "#ffb02e";
const IMAGE_DATA_URL = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i;

const id = (prefix: string) => optionalText.transform((value) => value ?? createId(prefix));
const optionalId = optionalText.transform((value) => value ?? undefined);
const rotation = z.number().catch(0).transform(normalizeRotation);
const dataUrl = z.string().trim().regex(IMAGE_DATA_URL);
const imageDataUrl = dataUrl.nullable().catch(null);
const stackOrder = z
  .number()
  .optional()
  .catch(undefined)
  .transform((value) =>
    value === undefined ? undefined : clamp(value, limits.MIN_STACK_ORDER, limits.MAX_STACK_ORDER),
  );
const audioUrl = z
  .string()
  .trim()
  .pipe(z.url({ protocol: /^https?$/ }).max(2_048))
  .transform((value) => new URL(value).href)
  .nullable()
  .catch(null);

function entities<T extends { id: string }>(item: z.ZodType<T>, limit: number) {
  return list(item, limit).transform((items) => {
    const used = new Set<string>();
    return items.map((entity) => {
      let candidate = entity.id;
      for (let suffix = 2; used.has(candidate); suffix += 1) {
        candidate = `${entity.id}-${suffix}`;
      }
      used.add(candidate);
      return { ...entity, id: candidate };
    });
  });
}

function tokenImages(image: string | null, variants: string[]): string[] {
  const unique = [...new Set(variants)];
  if (image !== null && !unique.includes(image)) {
    unique.unshift(image);
  }
  const kept = unique.slice(0, limits.MAX_TOKEN_IMAGE_VARIANTS);
  if (image !== null && !kept.includes(image)) {
    kept[kept.length - 1] = image;
  }
  return kept;
}

export const point = z.object({ x: z.number(), y: z.number() }).transform(({ x, y }) => ({
  x: clamp(x, 0, WORLD_WIDTH),
  y: clamp(y, 0, WORLD_HEIGHT),
}));

export const segment = z.preprocess(
  (input) => (Array.isArray(input) ? input.slice(0, 2) : input),
  z.tuple([point, point]),
);

const pool = (max: number) =>
  z
    .object({ current: integer(0, -max, max), max: integer(0, 0, max) })
    .optional()
    .catch(undefined);

const conditions = (limit: number) =>
  uniqueStrings(limit).transform((values) => (values.length > 0 ? values : undefined));

const frame = z.enum(["circle", "square", "none"]).catch("circle");
const objectLayer = z.enum(["below-tokens", "above-tokens"]).catch("below-tokens");

export const token = z
  .object({
    id: id("token"),
    name: text("Token"),
    x: number(WORLD_WIDTH / 2, 0, WORLD_WIDTH),
    y: number(WORLD_HEIGHT / 2, 0, WORLD_HEIGHT),
    size: number(80, 12, limits.MAX_TOKEN_SIZE),
    height: z.number().min(12).max(limits.MAX_TOKEN_SIZE).optional().catch(undefined),
    freeAspect: z.literal(true).optional().catch(undefined),
    rotation,
    color: color(DEFAULT_TOKEN_COLOR),
    imageDataUrl,
    variants: list(dataUrl, Number.POSITIVE_INFINITY),
    visible: flag(true),
    locked: flag(false),
    opacity: number(1, 0.1, 1),
    mirrorX: flag(false),
    mirrorY: flag(false),
    frame,
    showLabel: flag(false),
    libraryId: optionalText,
    stackOrder,
    conditions: conditions(limits.MAX_TOKEN_CONDITIONS),
    conditionRounds: z
      .record(z.string().max(40), z.number().int().min(1).max(limits.MAX_CONDITION_ROUNDS))
      .optional()
      .catch(undefined),
    hp: pool(limits.MAX_TOKEN_HP),
    pe: pool(limits.MAX_TOKEN_HP),
    san: pool(limits.MAX_TOKEN_HP),
    pd: pool(limits.MAX_TOKEN_HP),
    hpHiddenFromPlayers: z.literal(true).optional().catch(undefined),
    aura: z
      .object({ meters: number(3, 0.5, 200), color: color("#8fa9d9") })
      .optional()
      .catch(undefined),
    light: z
      .object({ meters: number(6, 0.5, 200) })
      .optional()
      .catch(undefined),
    groupId: optionalId,
    creatureId: optionalId,
    ownerId: optionalId,
    characterId: optionalId,
  })
  .transform((value) => ({ ...value, variants: tokenImages(value.imageDataUrl, value.variants) }));

export const STAMP_LIBRARY_ID = "stamp";
export const TEXT_LIBRARY_ID = "text";
export const SHAPE_LIBRARY_ID = "shape";
export const SHAPE_KINDS = ["rectangle", "ellipse", "arrow", "line"] as const;
export const MAX_MAP_TEXT = 120;
export const STAMP_ICON_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const stampIcon = z.string().max(64).regex(STAMP_ICON_PATTERN).nullable().catch(null);

export const tabletopObject = z.object({
  id: id("object"),
  libraryId: requiredText(),
  name: text("Objeto"),
  x: number(WORLD_WIDTH / 2, 0, WORLD_WIDTH),
  y: number(WORLD_HEIGHT / 2, 0, WORLD_HEIGHT),
  width: number(100, 12, WORLD_WIDTH),
  height: number(100, 12, WORLD_HEIGHT),
  rotation,
  visible: flag(true),
  locked: flag(false),
  opacity: number(1, 0.1, 1),
  mirrorX: flag(false),
  mirrorY: flag(false),
  lockAspectRatio: flag(true),
  layer: objectLayer,
  stackOrder,
  icon: stampIcon,
  color: color("#e9e3cf"),
  text: z.string().trim().min(1).max(MAX_MAP_TEXT).nullable().catch(null),
  shape: z.enum(SHAPE_KINDS).nullable().catch(null),
  fill: flag(false),
});

export const fogStroke = z
  .object({
    id: id("fog"),
    mode: z.enum(["hide", "reveal"]),
    shape: z.enum(["brush", "rectangle", "ellipse"]).catch("brush"),
    points: list(point, limits.MAX_POINTS_PER_STROKE),
    size: number(100, 1, 800),
  })
  .refine((stroke) => stroke.points.length >= (stroke.shape === "brush" ? 1 : 2));

export const drawStroke = z.object({
  id: id("draw"),
  color: color("#e2483d"),
  size: number(6, 1, 60),
  points: list(point, limits.MAX_POINTS_PER_STROKE).refine((points) => points.length > 0),
  masterOnly: z.literal(true).optional().catch(undefined),
  playerId: z.string().min(1).max(80).optional().catch(undefined),
});

export const areaTemplate = z.object({
  id: id("template"),
  shape: z.enum(["cone", "circle", "line", "square"]).catch("circle"),
  points: segment,
  color: color("#9fb4cc"),
  size: number(50, 1, 800),
  label: z.string().trim().max(40).catch(""),
  trigger: z.literal(true).optional().catch(undefined),
  soundId: z.string().min(1).max(80).optional().catch(undefined),
});

export const door = z.object({
  id: id("door"),
  points: segment,
  open: flag(false),
  locked: flag(false),
  secret: flag(false),
});

const background = z
  .object({
    color: color("#1a1a21"),
    imageDataUrl,
    imageName: optionalText,
    fit: z.enum(["cover", "contain", "stretch"]).catch("cover"),
  })
  .transform((value) => ({
    ...value,
    imageName: value.imageDataUrl === null ? null : value.imageName,
  }));

export const GRID_KINDS = ["square", "hex-pointy", "hex-flat"] as const;

const grid = z.object({
  kind: z.enum(GRID_KINDS).catch("square"),
  visible: flag(true),
  size: number(50, 8, 400),
  color: color("#ffffff"),
  opacity: number(0.18, 0, 1),
  metersPerCell: number(1.5, 0.1, 1_000),
  playersVisible: z.boolean().optional().catch(undefined),
});

export const fog = z.object({
  baseHidden: flag(false),
  strokes: entities(fogStroke, limits.MAX_FOG_STROKES),
  exploration: flag(false),
  explored: entities(fogStroke, limits.MAX_FOG_STROKES).transform((strokes) =>
    strokes.filter((stroke) => stroke.mode === "reveal"),
  ),
});

const lighting = z.object({
  darkness: number(0, 0, 1),
  color: color("#05050a"),
  followsHour: flag(false),
});

const sceneAudio = z.object({
  trackId: optionalText,
  volume: number(1, 0, 1),
  playlist: uniqueStrings(limits.MAX_PLAYLIST_TRACKS),
  shuffle: flag(false),
});

export const scene = z.object({
  id: id("scene"),
  name: text("Nova cena"),
  world: z
    .unknown()
    .optional()
    .transform(() => ({ width: WORLD_WIDTH, height: WORLD_HEIGHT })),
  background: withDefaults(background),
  grid: withDefaults(grid),
  objects: entities(tabletopObject, limits.MAX_OBJECTS),
  tokens: entities(token, limits.MAX_TOKENS),
  fog: withDefaults(fog),
  drawings: entities(drawStroke, limits.MAX_DRAWING_STROKES),
  templates: entities(areaTemplate, limits.MAX_AREA_TEMPLATES),
  doors: entities(door, limits.MAX_DOORS),
  lighting: withDefaults(lighting),
  audio: withDefaults(sceneAudio),
  notes: z.string().max(4_000).catch(""),
});

export const tokenLibraryItem = z
  .object({
    id: id("library"),
    name: text("Token"),
    creatureId: optionalId,
    imageDataUrl,
    variants: list(dataUrl, Number.POSITIVE_INFINITY),
    color: color(DEFAULT_TOKEN_COLOR),
    frame,
    opacity: number(1, 0.1, 1),
    defaultSize: number(80, 12, 600),
    rotation,
    mirrorX: flag(false),
    mirrorY: flag(false),
    showLabel: flag(false),
    createdOnTable: flag(false),
  })
  .transform((value) => ({ ...value, variants: tokenImages(value.imageDataUrl, value.variants) }));

export const objectLibraryItem = z.object({
  id: id("object-library"),
  name: text("Objeto"),
  imageDataUrl,
  defaultWidth: number(100, 12, WORLD_WIDTH),
  defaultHeight: number(100, 12, WORLD_HEIGHT),
  defaultLayer: objectLayer,
  lockAspectRatio: flag(true),
});

export const audioLibraryItem = z
  .object({
    id: id("audio"),
    name: text("Áudio"),
    kind: z.enum(["music", "sfx"]).catch("music"),
    url: audioUrl,
    blobId: optionalText,
    volume: number(1, 0, 1),
    loop: z.boolean().optional().catch(undefined),
  })
  .refine((item) => item.url !== null || item.blobId !== null)
  .transform((item) => ({
    ...item,
    blobId: item.url === null ? item.blobId : null,
    loop: item.loop ?? item.kind === "music",
  }));

const initiativeItem = z.object({
  id: id("initiative"),
  tokenId: optionalId,
  name: text("Combatente"),
  score: integer(0, -limits.MAX_INITIATIVE_SCORE, limits.MAX_INITIATIVE_SCORE),
  hp: pool(9_999),
  conditions: conditions(limits.MAX_INITIATIVE_CONDITIONS),
  color: color(DEFAULT_TOKEN_COLOR).optional(),
});

export const initiative = z
  .object({
    combatants: entities(initiativeItem, limits.MAX_INITIATIVE_COMBATANTS),
    round: integer(1, 1, limits.MAX_INITIATIVE_ROUND),
    currentTurnIndex: integer(0, 0, Number.MAX_SAFE_INTEGER),
  })
  .transform((value) => ({
    ...value,
    currentTurnIndex: Math.min(value.currentTurnIndex, Math.max(0, value.combatants.length - 1)),
  }));

export const progressClock = z
  .object({
    id: id("clock"),
    name: text("Relógio"),
    segments: integer(4, 2, limits.MAX_CLOCK_SEGMENTS),
    filled: integer(0, 0, limits.MAX_CLOCK_SEGMENTS),
    visible: flag(false),
  })
  .transform((clock) => ({ ...clock, filled: Math.min(clock.filled, clock.segments) }));

export const partyResource = z.object({
  id: id("resource"),
  name: text("Recurso"),
  value: integer(0, -limits.MAX_RESOURCE_VALUE, limits.MAX_RESOURCE_VALUE),
  visible: flag(true),
});

export const tableOptions = z.object({
  autoDying: flag(true),
  conditionIcons: flag(true),
  auras: flag(true),
  triggerAlerts: flag(true),
});

export const libraries = z.object({
  tokenLibrary: entities(tokenLibraryItem, limits.MAX_LIBRARY_ITEMS),
  objectLibrary: entities(objectLibraryItem, limits.MAX_LIBRARY_ITEMS),
  audioLibrary: entities(audioLibraryItem, limits.MAX_AUDIO_LIBRARY_ITEMS),
});

export const tabletopDocument = libraries.extend({
  title: text("Nova mesa"),
  scenes: entities(scene, limits.MAX_SCENES),
  activeSceneId: optionalText,
  playerSceneId: optionalText,
  shownToPlayers: flag(true),
  initiative: withDefaults(initiative),
  clocks: entities(progressClock, limits.MAX_CLOCKS),
  resources: entities(partyResource, limits.MAX_RESOURCES),
  worldHour: integer(12, 0, 23),
  options: withDefaults(tableOptions),
  updatedAt: z
    .string()
    .refine((value) => Number.isFinite(Date.parse(value)))
    .transform((value) => new Date(value).toISOString())
    .catch(() => new Date().toISOString()),
});

export function parseScene(input: unknown): TabletopScene {
  return scene.parse(asObject(input));
}

function withKnownReferences(
  entry: TabletopScene,
  { tokenLibrary, objectLibrary, audioLibrary }: Libraries,
) {
  const tokenIds = new Set(tokenLibrary.map((item) => item.id));
  const objectIds = new Set(objectLibrary.map((item) => item.id));
  const audioIds = new Set(audioLibrary.map((item) => item.id));
  const musicIds = new Set(
    audioLibrary.filter((item) => item.kind === "music").map((item) => item.id),
  );
  const { trackId, playlist } = entry.audio;

  return {
    ...entry,
    objects: entry.objects.filter(
      (object) =>
        object.icon !== null ||
        object.text !== null ||
        object.shape !== null ||
        objectIds.has(object.libraryId),
    ),
    tokens: entry.tokens.map((tokenEntity) =>
      tokenEntity.libraryId === null || tokenIds.has(tokenEntity.libraryId)
        ? tokenEntity
        : { ...tokenEntity, libraryId: null },
    ),
    audio: {
      ...entry.audio,
      trackId: trackId !== null && audioIds.has(trackId) ? trackId : null,
      playlist: playlist.filter((listed) => musicIds.has(listed)),
    },
  };
}

export function normalizeTabletopDocument(input: unknown): TabletopDocument {
  const root = asObject(input);
  const parsed = tabletopDocument.parse(root);
  const [firstScene = parseScene({ ...root, id: null, name: "Cena 1" }), ...otherScenes] =
    parsed.scenes;
  const scenes = [firstScene, ...otherScenes].map((entry) => withKnownReferences(entry, parsed));
  const sceneIds = new Set(scenes.map((entry) => entry.id));
  const knownSceneId = (sceneId: string | null) =>
    sceneId !== null && sceneIds.has(sceneId) ? sceneId : null;

  return {
    ...parsed,
    version: 2,
    scenes,
    activeSceneId: knownSceneId(parsed.activeSceneId) ?? firstScene.id,
    playerSceneId: knownSceneId(parsed.playerSceneId),
  };
}
