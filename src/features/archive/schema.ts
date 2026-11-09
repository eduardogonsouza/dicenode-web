import { z } from "zod";

const assetIds = z
  .array(z.string())
  .nullable()
  .catch(null)
  .transform((ids) => ids ?? []);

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
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const creatureListSchema = z.object({ creatures: z.array(creatureSchema) });

export const assetSchema = z.object({
  id: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
  url: z.string().optional(),
});

export const signedAssetsSchema = z.object({
  assets: z.array(assetSchema),
  expiresInSeconds: z.number(),
});
