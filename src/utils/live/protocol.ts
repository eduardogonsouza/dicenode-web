import { z } from "zod";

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
  round: z.number().int().min(1),
  currentId: z.string().nullable(),
  combatants: z.array(liveCombatantSchema).max(200),
});

export const snapshotMessageSchema = z.object({
  type: z.literal("snapshot"),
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
});

export const moveMessageSchema = z.object({
  type: z.literal("move"),
  sceneId: z.string(),
  kind: z.enum(["token", "object"]),
  id: z.string(),
  x: finite,
  y: finite,
  /** The snapshot this move was drawn over; older moves never undo a newer snapshot. */
  revision: z.number().optional(),
});

const cameraMessageSchema = z.object({
  type: z.literal("camera"),
  camera: cameraSchema.nullable(),
});

const forgeMessageSchema = z.object({ type: z.literal("forge") });

export const downMessageSchema = z.discriminatedUnion("type", [
  snapshotMessageSchema,
  moveMessageSchema,
  cameraMessageSchema,
  forgeMessageSchema,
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
});

const pointerMessageSchema = z.object({
  type: z.literal("pointer"),
  clientId,
  name: text,
  point: pointSchema.nullable(),
});

export const moveRequestMessageSchema = z.object({
  type: z.literal("move-request"),
  sceneId: z.string(),
  tokenId: z.string(),
  x: finite,
  y: finite,
  final: z.boolean(),
});

export const TOKEN_POOLS = ["hp", "pe", "san", "pd"] as const;

/** A player asks the master to change a token it controls; the master checks and applies it. */
export const tokenPatchMessageSchema = z.object({
  type: z.literal("token-patch"),
  sceneId: z.string(),
  tokenId: z.string(),
  pool: z.enum(TOKEN_POOLS).optional(),
  delta: z.number().int().min(-999).max(999).optional(),
  sizeDelta: finite.min(-600).max(600).optional(),
});

export const upMessageSchema = z.discriminatedUnion("type", [
  helloMessageSchema,
  presenceMessageSchema,
  pointerMessageSchema,
  moveRequestMessageSchema,
  tokenPatchMessageSchema,
]);

export const stampedSchema = z.object({ from: z.string(), message: z.unknown() });

export const localEnvelopeSchema = z.object({
  direction: z.enum(["down", "up"]),
  message: z.unknown(),
});
