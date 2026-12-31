import { z } from "zod";
import { createId } from "@/utils/id";
import {
  asObject,
  clamp,
  color,
  flag,
  freeText,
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
import { MAX_TOKEN_VARIANTS } from "@/utils/tabletop/model/limits";
import type { Libraries, TabletopDocument, TabletopScene } from "@/types/tabletop";
import { imageKey } from "@/utils/tabletop/editor/images";
import { loopsByDefault, SOUND_KINDS } from "@/utils/sound/kinds";
import { knownSceneAudio } from "@/utils/sound/sceneAudio";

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

const tokenBar = z
  .object({
    id: z.string().trim().min(1).max(80),
    name: z.string().trim().min(1).max(40),
    current: integer(0, 0, limits.MAX_TOKEN_HP),
    max: integer(0, 0, limits.MAX_TOKEN_HP),
  })
  .transform((bar) => ({ ...bar, current: Math.min(bar.current, bar.max) }));

const tokenBars = z
  .array(tokenBar)
  .min(1)
  .transform((bars) => bars.slice(0, limits.MAX_TOKEN_BARS))
  .optional()
  .catch(undefined);

const conditions = (limit: number) =>
  uniqueStrings(limit).transform((values) => (values.length > 0 ? values : undefined));

const frame = z.enum(["circle", "square", "none"]).catch("circle");
const objectLayer = z.enum(["below-tokens", "above-tokens"]).catch("below-tokens");

export type ImageId = `asset:${string}` | `sha:${string}`;

const IMAGE_ID = /^(?:asset|sha):[\w-]+$/i;

export const DEFAULT_FRAMING = { zoom: 1, x: 0, y: 0 } as const;
export const MIN_FRAMING_ZOOM = 0.5;
export const MAX_FRAMING_ZOOM = 4;
export const MAX_FRAMING_OFFSET = 0.5;

export const imageId = z
  .string()
  .trim()
  .regex(IMAGE_ID)
  .transform((value) => value as ImageId);

export const framing = withDefaults(
  z.object({
    zoom: number(DEFAULT_FRAMING.zoom, MIN_FRAMING_ZOOM, MAX_FRAMING_ZOOM),
    x: number(DEFAULT_FRAMING.x, -MAX_FRAMING_OFFSET, MAX_FRAMING_OFFSET),
    y: number(DEFAULT_FRAMING.y, -MAX_FRAMING_OFFSET, MAX_FRAMING_OFFSET),
  }),
);

export const variant = z.object({
  id: z.string().trim().min(1).max(80),
  imageId,
  framing,
});

export const token = z.object({
  id: id("token"),
  name: text("Token"),
  x: number(WORLD_WIDTH / 2, 0, WORLD_WIDTH),
  y: number(WORLD_HEIGHT / 2, 0, WORLD_HEIGHT),
  size: number(80, 12, limits.MAX_TOKEN_SIZE),
  height: z.number().min(12).max(limits.MAX_TOKEN_SIZE).optional().catch(undefined),
  freeAspect: z.literal(true).optional().catch(undefined),
  rotation,
  color: color(DEFAULT_TOKEN_COLOR),
  variantId: optionalText,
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
  bars: tokenBars,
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
});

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
  groupId: optionalId,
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
  onLeave: z.literal(true).optional().catch(undefined),
  once: z.literal(true).optional().catch(undefined),
  spent: z.literal(true).optional().catch(undefined),
  stopsMusic: z.literal(true).optional().catch(undefined),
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
});

const lighting = z.object({
  darkness: number(0, 0, 1),
  color: color("#05050a"),
  followsHour: flag(false),
});

const sceneAudio = z.object({
  trackId: optionalText,
  volume: number(1, 0, 1),
  playlist: uniqueStrings(limits.MAX_AUDIO_LIBRARY_ITEMS),
  shuffle: flag(false),
  repeat: flag(true),
  status: z.enum(["playing", "paused", "stopped"]).catch("playing"),
  ambience: uniqueStrings(limits.MAX_AUDIO_LIBRARY_ITEMS),
  ambienceStopped: flag(false),
});

const channel = z.object({ volume: number(1, 0, 1), muted: flag(false) });

export const soundMixer = z.object({
  fade: number(1.2, 0, limits.MAX_SOUND_FADE),
  ducking: flag(true),
  channels: withDefaults(
    z.object({
      music: withDefaults(channel),
      ambient: withDefaults(channel),
      sfx: withDefaults(channel),
      voice: withDefaults(channel),
      narration: withDefaults(channel),
    }),
  ),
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
  notes: freeText(limits.MAX_SCENE_NOTES),
});

export const tokenLibraryItem = z
  .object({
    id: id("library"),
    name: text("Token"),
    creatureId: optionalId,
    characterId: optionalId,
    variants: list(variant, limits.MAX_TOKEN_VARIANTS),
    defaultVariantId: optionalText,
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
  .transform((value) => {
    const seen = new Set<string>();
    const variants = value.variants.filter((entry) => !seen.has(entry.id) && seen.add(entry.id));
    const defaultVariantId =
      variants.find((entry) => entry.id === value.defaultVariantId)?.id ?? variants[0]?.id ?? null;
    return { ...value, variants, defaultVariantId };
  });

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
    kind: z.enum(SOUND_KINDS).catch("music"),
    url: audioUrl,
    blobId: optionalText,
    assetId: z.uuid().optional().catch(undefined),
    favorite: z.literal(true).optional().catch(undefined),
    volume: number(1, 0, 1),
    loop: z.boolean().optional().catch(undefined),
  })
  .refine((item) => item.url !== null || item.blobId !== null)
  .transform(({ assetId, ...item }) => ({
    ...item,
    blobId: item.url === null ? item.blobId : null,
    ...(item.url === null && assetId ? { assetId } : {}),
    loop: item.loop ?? loopsByDefault(item.kind),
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
    reachedRound: z.number().int().min(1).optional().catch(undefined),
    announceHiddenTurns: z.boolean().optional(),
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

const images = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform(
    (record) =>
      Object.fromEntries(
        Object.entries(record).filter(
          ([key, value]) => imageId.safeParse(key).success && dataUrl.safeParse(value).success,
        ),
      ) as Record<ImageId, string>,
  );

export const tabletopDocument = libraries.extend({
  images,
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
  mixer: withDefaults(soundMixer),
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
  const tokenItems = new Map(tokenLibrary.map((item) => [item.id, item]));
  const objectIds = new Set(objectLibrary.map((item) => item.id));

  return {
    ...entry,
    objects: entry.objects.filter(
      (object) =>
        object.icon !== null ||
        object.text !== null ||
        object.shape !== null ||
        objectIds.has(object.libraryId),
    ),
    tokens: entry.tokens.map((tokenEntity) => {
      const item =
        tokenEntity.libraryId === null ? undefined : tokenItems.get(tokenEntity.libraryId);
      const variantId = item?.variants.some((listed) => listed.id === tokenEntity.variantId)
        ? tokenEntity.variantId
        : (item?.defaultVariantId ?? null);
      return tokenEntity.variantId === variantId && (item || tokenEntity.libraryId === null)
        ? tokenEntity
        : { ...tokenEntity, libraryId: item ? tokenEntity.libraryId : null, variantId };
    }),
    audio: knownSceneAudio(entry.audio, audioLibrary),
  };
}

export function normalizeTabletopDocument(input: unknown): TabletopDocument {
  const root = asObject(migrateToV3(input, () => undefined));
  const parsed = tabletopDocument.parse(root);
  const [firstScene = parseScene({ ...root, id: null, name: "Cena 1" }), ...otherScenes] =
    parsed.scenes;
  const scenes = [firstScene, ...otherScenes].map((entry) => withKnownReferences(entry, parsed));
  const sceneIds = new Set(scenes.map((entry) => entry.id));
  const knownSceneId = (sceneId: string | null) =>
    sceneId !== null && sceneIds.has(sceneId) ? sceneId : null;

  return pruneImages({
    ...parsed,
    version: 3,
    scenes,
    activeSceneId: knownSceneId(parsed.activeSceneId) ?? firstScene.id,
    playerSceneId: knownSceneId(parsed.playerSceneId),
  });
}

const ROUND = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const rotate = (value: number, bits: number) => (value >>> bits) | (value << (32 - bits));

export function sha256Hex(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor((bytes.length * 8) / 2 ** 32));
  view.setUint32(padded.length - 4, (bytes.length * 8) >>> 0);
  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const words = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4);
    }
    for (let index = 16; index < 64; index += 1) {
      const low = words[index - 15]!;
      const high = words[index - 2]!;
      const s0 = rotate(low, 7) ^ rotate(low, 18) ^ (low >>> 3);
      const s1 = rotate(high, 17) ^ rotate(high, 19) ^ (high >>> 10);
      words[index] = (words[index - 16]! + s0 + words[index - 7]! + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = hash as unknown as number[];
    for (let index = 0; index < 64; index += 1) {
      const t1 =
        (h! +
          (rotate(e!, 6) ^ rotate(e!, 11) ^ rotate(e!, 25)) +
          ((e! & f!) ^ (~e! & g!)) +
          ROUND[index]! +
          words[index]!) >>>
        0;
      const t2 =
        ((rotate(a!, 2) ^ rotate(a!, 13) ^ rotate(a!, 22)) +
          ((a! & b!) ^ (a! & c!) ^ (b! & c!))) >>>
        0;
      h = g;
      g = f;
      f = e;
      e = (d! + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, h].forEach((value, index) => {
      hash[index] = (hash[index]! + value!) >>> 0;
    });
  }
  return Array.from(hash, (word) => word.toString(16).padStart(8, "0")).join("");
}

export function shaImageId(dataUrl: string): ImageId {
  return `sha:${sha256Hex(dataUrl)}`;
}

export async function imageIdOf(dataUrl: string): Promise<ImageId> {
  return `sha:${await imageKey(dataUrl)}`;
}

export function assetImageId(assetId: string): ImageId {
  return `asset:${assetId.toLowerCase()}`;
}

export function usedImageIds(
  tokenLibrary: ReadonlyArray<{ variants: ReadonlyArray<{ imageId: ImageId }> }>,
) {
  return new Set(tokenLibrary.flatMap((item) => item.variants.map((entry) => entry.imageId)));
}

export function pruneImages<
  T extends {
    images: Readonly<Record<ImageId, string>>;
    tokenLibrary: ReadonlyArray<{ variants: ReadonlyArray<{ imageId: ImageId }> }>;
  },
>(doc: T): T {
  const used = usedImageIds(doc.tokenLibrary);
  const ids = Object.keys(doc.images) as ImageId[];
  if (ids.every((id) => used.has(id))) {
    return doc;
  }
  return {
    ...doc,
    images: Object.fromEntries(ids.filter((id) => used.has(id)).map((id) => [id, doc.images[id]])),
  };
}

type Raw = Record<string, unknown>;
type AssetOf = (dataUrl: string) => string | undefined;
type HashOf = (dataUrl: string) => string;

const isImage = (value: unknown): value is string =>
  typeof value === "string" && IMAGE_DATA_URL.test(value.trim());

const isRaw = (value: unknown): value is Raw =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function imagesOf(entry: Raw): { shown: string | null; all: string[] } {
  const shown = isImage(entry.imageDataUrl) ? entry.imageDataUrl.trim() : null;
  const listed = Array.isArray(entry.variants) ? entry.variants.filter(isImage) : [];
  const all = [...new Set([...(shown ? [shown] : []), ...listed.map((value) => value.trim())])];
  return { shown, all };
}

function withoutImageFields(entry: Raw): Raw {
  return Object.fromEntries(
    Object.entries(entry).filter(([key]) => key !== "imageDataUrl" && key !== "variants"),
  );
}

export function needsMigration(input: unknown): boolean {
  const { version } = asObject(input) as Raw;
  return typeof version !== "number" || version < 3;
}

export function migrateToV3(input: unknown, assetOf: AssetOf, hashOf: HashOf = sha256Hex): unknown {
  if (!needsMigration(input)) {
    return input;
  }
  const root = asObject(input) as Raw;
  const images: Record<ImageId, string> = {};
  const idOf = (dataUrl: string): ImageId => {
    const asset = assetOf(dataUrl);
    const id: ImageId = asset ? `asset:${asset.toLowerCase()}` : `sha:${hashOf(dataUrl)}`;
    images[id] = dataUrl;
    return id;
  };

  const items = new Map<string, Raw & { imageIds: ImageId[] }>();
  const order: string[] = [];
  const addItem = (id: string, item: Raw, imageIds: ImageId[]) => {
    items.set(id, { ...withoutImageFields(item), id, imageIds });
    order.push(id);
  };
  for (const item of Array.isArray(root.tokenLibrary) ? root.tokenLibrary.filter(isRaw) : []) {
    if (typeof item.id !== "string" || items.has(item.id)) {
      continue;
    }
    const { shown, all } = imagesOf(item);
    const ids = all.map(idOf);
    addItem(item.id, { ...item, defaultImageId: shown ? idOf(shown) : (ids[0] ?? null) }, ids);
  }

  const include = (itemId: string, imageIds: ImageId[], keep: ImageId | null) => {
    const item = items.get(itemId)!;
    const merged = [...new Set([...item.imageIds, ...imageIds])];
    const kept = merged.slice(0, MAX_TOKEN_VARIANTS);
    if (keep && !kept.includes(keep)) {
      kept[kept.length - 1] = keep;
    }
    item.imageIds = kept;
  };

  const migrateToken = (tokenEntry: Raw): Raw => {
    const token = withoutImageFields(tokenEntry);
    const { shown, all } = imagesOf(tokenEntry);
    const shownId = shown ? idOf(shown) : null;
    const ids = all.map(idOf);
    const itemId = typeof tokenEntry.libraryId === "string" ? tokenEntry.libraryId : null;
    const item = itemId ? items.get(itemId) : undefined;
    if (ids.length === 0) {
      return { ...token, variantId: null };
    }
    if (item && itemId) {
      const linked = typeof item.creatureId === "string" && item.creatureId.trim() !== "";
      if (!linked || shownId === null || item.imageIds.includes(shownId)) {
        include(itemId, ids, shownId);
        return { ...token, variantId: shownId };
      }
      const ownId = `${itemId}-${String(tokenEntry.id ?? "token")}`;
      if (!items.has(ownId)) {
        addItem(
          ownId,
          { ...item, creatureId: null, createdOnTable: true, defaultImageId: shownId },
          ids,
        );
      }
      include(ownId, ids, shownId);
      return { ...token, libraryId: ownId, variantId: shownId };
    }
    const setKey = [...ids].sort().join("|");
    const sharedId = `library-migrated-${sha256Hex(setKey).slice(0, 12)}`;
    if (!items.has(sharedId)) {
      addItem(
        sharedId,
        {
          name: tokenEntry.name,
          color: tokenEntry.color,
          frame: tokenEntry.frame,
          opacity: tokenEntry.opacity,
          defaultSize: tokenEntry.size,
          rotation: tokenEntry.rotation,
          mirrorX: tokenEntry.mirrorX,
          mirrorY: tokenEntry.mirrorY,
          showLabel: tokenEntry.showLabel,
          createdOnTable: true,
          defaultImageId: shownId ?? ids[0],
        },
        ids,
      );
    }
    return { ...token, libraryId: sharedId, variantId: shownId ?? ids[0] };
  };

  const scenes = (Array.isArray(root.scenes) ? root.scenes : []).map((scene) =>
    isRaw(scene) && Array.isArray(scene.tokens)
      ? {
          ...scene,
          tokens: scene.tokens.map((entry) => (isRaw(entry) ? migrateToken(entry) : entry)),
        }
      : scene,
  );

  const tokenLibrary = order.map((id) => {
    const { imageIds, defaultImageId, ...item } = items.get(id)!;
    return {
      ...item,
      variants: imageIds.map((imageId) => ({
        id: imageId,
        imageId,
        framing: { ...DEFAULT_FRAMING },
      })),
      defaultVariantId: defaultImageId,
    };
  });

  return { ...root, version: 3, images, tokenLibrary, scenes };
}
