import { z } from "zod";

export const characterSchema = z.object({
  id: z.string(),
  ownerId: z.string(),
  campaignId: z.string().nullable(),
  name: z.string(),
  playerName: z.string().nullable(),
  system: z.string(),
  imageAssetId: z.string().nullable(),
  revision: z.number(),
  data: z.unknown(),
  notes: z.string().nullable(),
  deletedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const characterListSchema = z.object({ characters: z.array(characterSchema) });

export const catalogEntrySchema = z.object({
  id: z.string(),
  kind: z.string(),
  slug: z.string(),
  name: z.string(),
  source: z.string(),
  ownerId: z.string().nullable(),
  campaignId: z.string().nullable(),
  data: z
    .record(z.string(), z.unknown())
    .nullable()
    .catch({})
    .transform((data) => data ?? {}),
});

export const catalogListSchema = z.object({ entries: z.array(catalogEntrySchema) });
