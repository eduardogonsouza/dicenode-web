import { z } from "zod";

const assetIds = z
  .array(z.string())
  .nullable()
  .catch(null)
  .transform((ids) => ids ?? []);

const scopeId = z
  .string()
  .nullable()
  .optional()
  .catch(null)
  .transform((id) => id ?? null);

export const tokenItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  frame: z.enum(["circle", "square", "none"]).catch("circle"),
  opacity: z.number(),
  defaultSize: z.number(),
  rotation: z.number(),
  mirrorX: z.boolean(),
  mirrorY: z.boolean(),
  showLabel: z.boolean(),
  imageAssetId: z.string().nullable(),
  variantAssetIds: assetIds,
  campaignId: scopeId,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tokenItemListSchema = z.object({ items: z.array(tokenItemSchema) });

export const objectItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  defaultWidth: z.number(),
  defaultHeight: z.number(),
  defaultLayer: z.enum(["below-tokens", "above-tokens"]).catch("below-tokens"),
  lockAspectRatio: z.boolean(),
  imageAssetId: z.string().nullable(),
  campaignId: scopeId,
  sourceId: scopeId,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const objectItemListSchema = z.object({ items: z.array(objectItemSchema) });

export const creatureSchema = z.object({
  id: z.string(),
  name: z.string(),
  system: z.string(),
  imageAssetId: z.string().nullable(),
  data: z
    .record(z.string(), z.unknown())
    .nullable()
    .catch({})
    .transform((data) => data ?? {}),
  notes: z.string().nullable(),
  campaignId: scopeId,
  sourceId: scopeId,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const creatureListSchema = z.object({ creatures: z.array(creatureSchema) });

const linked = { linked: z.boolean().catch(false) };

export const campaignBestiarySchema = z.object({
  creatures: z.array(creatureSchema.extend(linked)),
  tokens: z.array(tokenItemSchema),
  objects: z.array(objectItemSchema.extend(linked)),
});

export const campaignEntryCopySchema = z.object({
  creature: creatureSchema.optional(),
  token: tokenItemSchema.optional(),
  object: objectItemSchema.optional(),
});

export const assetSchema = z.object({
  id: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
  url: z.string().optional(),
  thumbnailUrl: z.string().optional(),
});

export const signedAssetsSchema = z.object({
  assets: z.array(assetSchema),
  expiresInSeconds: z.number(),
});
