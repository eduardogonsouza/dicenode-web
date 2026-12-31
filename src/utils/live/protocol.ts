import { z } from "zod";
import { SOUND_KINDS } from "@/utils/sound/kinds";
import { MAX_KEPT_AUDIO_BYTES, MAX_SOUND_FADE } from "@/utils/tabletop/model/limits";

export const LIVE_CHANNEL_PREFIX = "dicenode-live:";

const finite = z.number().finite();
const text = z.string().max(200);
const clientId = z.string().min(1).max(80);

const pointSchema = z.object({ x: finite, y: finite });

export const cameraSchema = z.object({
  x: finite,
  y: finite,
  width: finite.positive(),
  height: finite.positive(),
});

const liveCombatantSchema = z.object({
  id: z.string(),
  name: text,
  tokenId: z.string().nullable(),
  color: z.string().nullable(),
});

export const liveInitiativeSchema = z.object({
  announceHiddenTurn: z.literal(true).optional(),
  round: z.number().int().min(1),
  currentId: z.string().nullable(),
  combatants: z.array(liveCombatantSchema).max(200),
});

export const liveClockSchema = z.object({
  id: z.string().max(80),
  name: text,
  segments: z.number().int().min(2).max(12),
  filled: z.number().int().min(0).max(12),
});

export const liveResourceSchema = z.object({
  id: z.string().max(80),
  name: text,
  value: z.number().int(),
});

export const MAX_POLL_OPTIONS = 6;

export const pollSchema = z.object({
  id: clientId,
  question: z.string().max(120),
  options: z.array(z.string().min(1).max(60)).min(2).max(MAX_POLL_OPTIONS),
});

export const SOUND_HEALTH = ["ok", "muted", "blocked", "loading", "error"] as const;
export const SOUND_OUTPUTS = ["all", "online", "screen", "master"] as const;
export const MAX_LIVE_VOICES = 48;
export const SOUND_CHUNK_BYTES = 384 * 1024;

const soundFileId = z.string().min(1).max(160);

export const soundSourceSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("url"), url: z.url({ protocol: /^https?$/ }).max(2_048) }),
  z.object({ type: z.literal("youtube"), videoId: z.string().regex(/^[\w-]{11}$/) }),
  z.object({ type: z.literal("file"), id: soundFileId, asset: z.uuid().nullable() }),
]);

const liveVoiceSchema = z.object({
  id: z.string().min(1).max(200),
  kind: z.enum(SOUND_KINDS),
  name: text,
  source: soundSourceSchema,
  level: z.number().min(0).max(1),
  loop: z.boolean(),
  paused: z.boolean(),
  startedAt: finite.optional(),
});

export const soundMessageSchema = z.object({
  type: z.literal("sound"),
  stamp: finite,
  fade: finite.min(0).max(MAX_SOUND_FADE),
  ducking: z.boolean(),
  silent: z.boolean(),
  voices: z.array(liveVoiceSchema).max(MAX_LIVE_VOICES),
});

export const soundFileMessageSchema = z
  .object({
    type: z.literal("sound-file"),
    id: soundFileId,
    index: z.int().min(0),
    total: z
      .int()
      .min(1)
      .max(Math.ceil(MAX_KEPT_AUDIO_BYTES / SOUND_CHUNK_BYTES)),
    data: z.base64().max(4 * Math.ceil(SOUND_CHUNK_BYTES / 3)),
    mime: z
      .string()
      .regex(/^audio\/[\w.+-]+$/)
      .max(100),
  })
  .refine(({ index, total }) => index < total);

export const clockReplySchema = z.object({
  type: z.literal("clock"),
  clientId,
  sentAt: finite,
  at: finite,
});

export const LIVE_PROTOCOL = 5;

const dragId = z.string().min(1).max(80);

export const snapshotMessageSchema = z.object({
  type: z.literal("snapshot"),
  protocol: z.number().optional(),
  revision: z.number(),
  title: text,
  sceneNumber: z.string().max(8),
  scene: z.record(z.string(), z.unknown()),
  objectImages: z.record(z.string(), z.string().nullable()),
  images: z.record(z.string(), z.string()),
  assets: z.record(z.string(), z.string()),
  initiative: liveInitiativeSchema.nullable(),
  camera: cameraSchema.nullable(),
  ownTokensMovable: z.boolean(),
  pause: z.string().max(120).nullable().catch(null),
  clocks: z.array(liveClockSchema).max(20).catch([]),
  resources: z.array(liveResourceSchema).max(20).catch([]),
  poll: pollSchema.nullable().catch(null),
  highlight: clientId.nullable().catch(null),
  playersDraw: z.boolean().catch(false),
  holds: z.record(z.string(), text).catch({}),
  display: z
    .object({ conditionIcons: z.boolean(), auras: z.boolean() })
    .catch({ conditionIcons: true, auras: true }),
});

export const moveMessageSchema = z.object({
  type: z.literal("move"),
  sceneId: z.string(),
  kind: z.enum(["token", "object"]),
  id: z.string(),
  x: finite,
  y: finite,
  revision: z.number().optional(),
  dragId: dragId.optional(),
});

export const holdMessageSchema = z.object({
  type: z.literal("hold"),
  tokenId: z.string(),
  name: text.nullable(),
});

export const dragDeniedMessageSchema = z.object({
  type: z.literal("drag-denied"),
  tokenId: z.string(),
  dragId,
  x: finite,
  y: finite,
  reason: z.enum(["locked", "held", "hidden", "preempted"]),
  name: text.nullable().optional(),
});

const cameraMessageSchema = z.object({
  type: z.literal("camera"),
  camera: cameraSchema.nullable(),
});

const forgeMessageSchema = z.object({ type: z.literal("forge") });

const pingMessageSchema = z.object({
  type: z.literal("ping"),
  sceneId: z.string(),
  x: finite,
  y: finite,
});

const sketchMessageSchema = z.object({
  type: z.literal("sketch"),
  sceneId: z.string(),
  color: z.string().max(32),
  size: finite.min(1).max(60),
  points: z.array(pointSchema).min(2).max(2_000),
});

export const rulerSchema = z.object({ from: pointSchema, to: pointSchema });

const rulerMessageSchema = z.object({
  type: z.literal("ruler"),
  sceneId: z.string(),
  ruler: rulerSchema.nullable(),
});

export const pauseSchema = z.string().max(120).nullable();

const waitingMessageSchema = z.object({
  type: z.literal("waiting"),
  protocol: z.number(),
  pause: pauseSchema,
});

const pollMessageSchema = z.object({ type: z.literal("poll"), poll: pollSchema.nullable() });

const highlightMessageSchema = z.object({
  type: z.literal("highlight"),
  highlight: clientId.nullable(),
});

const rosterMessageSchema = z.object({
  type: z.literal("roster"),
  users: z.array(z.string().max(80)).max(1_000),
});

export const downMessageSchema = z.discriminatedUnion("type", [
  rosterMessageSchema,
  snapshotMessageSchema,
  soundMessageSchema,
  soundFileMessageSchema,
  clockReplySchema,
  moveMessageSchema,
  cameraMessageSchema,
  forgeMessageSchema,
  pingMessageSchema,
  sketchMessageSchema,
  rulerMessageSchema,
  waitingMessageSchema,
  pollMessageSchema,
  highlightMessageSchema,
  holdMessageSchema,
  dragDeniedMessageSchema,
]);

const helloMessageSchema = z.object({
  type: z.literal("hello"),
  clientId,
  name: text,
});

const presenceMessageSchema = z.object({
  type: z.literal("presence"),
  clientId,
  name: text,
  leaving: z.boolean().optional(),
  pendingImages: z.number().int().nonnegative().optional(),
  sound: z.enum(SOUND_HEALTH).optional().catch(undefined),
});

const soundNeedSchema = z.object({ type: z.literal("sound-need"), clientId, id: soundFileId });

const clockAskSchema = z.object({ type: z.literal("clock"), clientId, sentAt: finite });

const pointerMessageSchema = z.object({
  type: z.literal("pointer"),
  clientId,
  name: text,
  point: pointSchema.nullable(),
});

export const dragMessageSchema = z.object({
  type: z.literal("drag"),
  phase: z.enum(["grab", "move", "drop"]),
  sceneId: z.string(),
  tokenId: z.string(),
  dragId,
  x: finite,
  y: finite,
});

export const TOKEN_POOLS = ["hp", "pe", "san", "pd"] as const;

export const tokenPatchMessageSchema = z.object({
  type: z.literal("token-patch"),
  sceneId: z.string(),
  tokenId: z.string(),
  pool: z.enum(TOKEN_POOLS).optional(),
  bar: z.string().max(80).optional(),
  delta: z.number().int().min(-999).max(999).optional(),
  sizeDelta: finite.min(-600).max(600).optional(),
});

const voteMessageSchema = z.object({
  type: z.literal("vote"),
  clientId,
  pollId: clientId,
  option: z
    .number()
    .int()
    .min(0)
    .max(MAX_POLL_OPTIONS - 1),
});

export const drawRequestMessageSchema = z.object({
  type: z.literal("draw-request"),
  sceneId: z.string(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  points: z.array(pointSchema).min(2).max(2_000),
});

export const upMessageSchema = z.discriminatedUnion("type", [
  helloMessageSchema,
  presenceMessageSchema,
  soundNeedSchema,
  clockAskSchema,
  pointerMessageSchema,
  dragMessageSchema,
  tokenPatchMessageSchema,
  voteMessageSchema,
  drawRequestMessageSchema,
]);

export const stampedSchema = z.object({ from: z.string(), message: z.unknown() });

const peerSession = z.string().min(1).max(80);
const peerClock = z.number().int().nonnegative();
const peerEditSchema = z.object({
  key: z.string().min(1).max(200),
  clock: peerClock,
  session: peerSession,
  value: z.unknown(),
});
const peerHeader = {
  type: z.literal("peer"),
  session: peerSession,
  active: peerClock,
  joining: z.boolean(),
};

export const anyPeerMessage = z.object({ type: peerHeader.type });

export const peerMessageSchema = z.discriminatedUnion("kind", [
  z.object({ ...peerHeader, kind: z.literal("hello") }),
  z.object({ ...peerHeader, kind: z.literal("present") }),
  z.object({ ...peerHeader, kind: z.literal("bye") }),
  z.object({
    ...peerHeader,
    kind: z.literal("change"),
    seq: peerClock,
    edits: z.array(peerEditSchema),
  }),
  z.object({
    ...peerHeader,
    kind: z.literal("state"),
    revision: z.number().int().nullable(),
    edits: z.array(peerEditSchema),
  }),
  z.object({
    ...peerHeader,
    kind: z.literal("saved"),
    revision: z.number().int(),
    seen: z.record(z.string(), z.number()),
    pull: z.boolean(),
  }),
]);

export const localEnvelopeSchema = z.object({
  direction: z.enum(["down", "up", "peer"]),
  message: z.unknown(),
});
