import { z } from "zod";

export const rollRecordSchema = z.object({
  id: z.string(),
  characterId: z.string(),
  characterName: z.string(),
  campaignId: z.string().nullable(),
  label: z.string().nullable(),
  sides: z.number(),
  modifier: z.number(),
  mode: z.enum(["keep-highest", "keep-lowest", "sum"]),
  rolls: z.array(z.number()),
  total: z.number(),
  createdAt: z.string(),
  avatarUrl: z.string().optional(),
  userId: z.string().nullable().optional(),
});

export const rollListSchema = z.object({ rolls: z.array(rollRecordSchema) });
