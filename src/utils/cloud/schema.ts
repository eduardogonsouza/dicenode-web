import { z } from "zod";
import { campaignSchema, tabletopSchema } from "@/utils/campaigns/schema";

export const cloudTabletopSchema = tabletopSchema.extend({ revision: z.number() });

export const snapshotSchema = cloudTabletopSchema.extend({
  snapshot: z.unknown().nullable().optional(),
});

export const tabletopVersionSchema = z.object({
  id: z.string(),
  reason: z.enum(["auto", "overwritten", "discarded"]),
  revision: z.number().nullable(),
  sceneNames: z.array(z.string()),
  savedAt: z.string(),
  createdAt: z.string(),
});

export const tabletopVersionListSchema = z.object({
  versions: z.array(tabletopVersionSchema),
});

export const tabletopVersionSnapshotSchema = tabletopVersionSchema.extend({
  snapshot: z.unknown(),
});

export const guestUploadSchema = z.object({
  campaign: campaignSchema,
  tabletops: z.array(z.object({ id: z.string(), name: z.string() })).min(1),
});

export const syncMemorySchema = z.object({
  userId: z.string(),
  revision: z.number(),
  dirty: z.boolean(),
});
