import { z } from "zod";
import { campaignSchema, tabletopSchema } from "@/features/campaigns/schema";

export const cloudTabletopSchema = tabletopSchema.extend({ revision: z.number() });

export const snapshotSchema = cloudTabletopSchema.extend({
  snapshot: z.unknown().nullable().optional(),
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

export const knownAssetsSchema = z.record(z.string(), z.string());
