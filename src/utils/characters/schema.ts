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
  vitalsRevision: z.number().default(0),
  data: z.unknown(),
  notes: z.string().nullable(),
  deliveredUnseen: z.boolean().default(false),
  deletedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const tokenImage = z.object({ tokenAssetId: z.string().min(1) });

export function tokenAssetOf(character: z.output<typeof characterSchema>): string | null {
  const parsed = tokenImage.safeParse(character.data);
  return parsed.success ? parsed.data.tokenAssetId : character.imageAssetId;
}

export const characterListSchema = z.object({ characters: z.array(characterSchema) });

export const catalogEntrySchema = z.object({
  id: z.string(),
  kind: z.string(),
  slug: z.string(),
  name: z.string(),
  source: z.string(),
  ownerId: z.string().nullable(),
  campaignId: z.string().nullable(),
  draft: z.boolean().default(false),
  data: z
    .record(z.string(), z.unknown())
    .nullable()
    .catch({})
    .transform((data) => data ?? {}),
});

export const catalogListSchema = z.object({ entries: z.array(catalogEntrySchema) });
