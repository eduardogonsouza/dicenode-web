import { DEFAULT_SYSTEM } from "@/utils/systems/systems";
import { z } from "zod";
import { rollRecordSchema } from "@/utils/dice/schema";

export const profileRelationSchema = z.enum(["self", "master", "member", "stranger"]);

const visibilityLevelSchema = z.enum(["members", "masters", "self"]);

export const profileVisibilitySchema = z.object({
  about: visibilityLevelSchema,
  play: visibilityLevelSchema,
  discord: visibilityLevelSchema,
  stats: visibilityLevelSchema,
  campaigns: visibilityLevelSchema,
  showcase: visibilityLevelSchema,
});

export const userProfileSchema = z.object({
  userId: z.string(),
  displayName: z.string().nullable(),
  relation: profileRelationSchema,
  avatarUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  pronouns: z.string().optional(),
  bio: z.string().optional(),
  discord: z.string().optional(),
  likes: z.array(z.string()).optional(),
  experience: z.enum(["new", "some", "veteran"]).optional(),
  experienceYears: z.number().optional(),
  favoriteElement: z.enum(["sangue", "morte", "conhecimento", "energia", "medo"]).optional(),
  availability: z.array(z.string()).optional(),
  limits: z.object({ lines: z.array(z.string()), veils: z.array(z.string()) }).optional(),
  campaigns: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        role: z.enum(["master", "player"]),
        players: z.number(),
        shared: z.boolean(),
      }),
    )
    .optional(),
  agents: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        campaignId: z.string().nullable(),
        system: z.string().default(DEFAULT_SYSTEM),
        imageUrl: z.string().optional(),
        data: z.unknown(),
        showcased: z.boolean(),
      }),
    )
    .optional(),
  stats: z
    .object({
      rolls: z.number(),
      naturalTwenties: z.number(),
      highest: rollRecordSchema.optional(),
      unluckiest: z
        .object({ sides: z.number(), count: z.number(), average: z.number() })
        .optional(),
    })
    .optional(),
  editable: z
    .object({
      avatarAssetId: z.string().nullable(),
      coverAssetId: z.string().nullable(),
      showcaseCharacterIds: z.array(z.string()),
      visibility: profileVisibilitySchema,
    })
    .optional(),
});

export const storageUsageSchema = z.object({
  usedBytes: z.number().nonnegative(),
  quotaBytes: z.number().positive(),
});
