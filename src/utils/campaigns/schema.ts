import { z } from "zod";
import { DEFAULT_SYSTEM } from "@/utils/systems/systems";

export const memberRoleSchema = z.enum(["master", "player"]);

export const campaignSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  system: z.string().catch(DEFAULT_SYSTEM),
  resource: z.enum(["pe-san", "pd"]).nullable().catch(null),
  rules: z.record(z.string(), z.string()).catch({}),
  nextSessionAt: z.string().nullable().optional().catch(null),
  deletedAt: z.string().nullable(),
  tabletopId: z.string().nullable(),
  tabletopUpdatedAt: z.string().nullable(),
  role: memberRoleSchema,
  coverUrl: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const campaignListSchema = z.object({ campaigns: z.array(campaignSchema) });

export const sessionSchema = z.object({
  at: z.string().nullable(),
  answers: z.array(z.object({ userId: z.string(), going: z.boolean() })),
});

export const taskSchema = z.object({ id: z.string(), body: z.string(), done: z.boolean() });

export const taskListSchema = z.object({ tasks: z.array(taskSchema) });

export const tabletopSchema = z.object({
  id: z.string(),
  campaignId: z.string(),
  name: z.string(),
  snapshotUpdatedAt: z.string().nullable(),
  deletedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tabletopListSchema = z.object({ tabletops: z.array(tabletopSchema) });

export const memberSchema = z.object({
  userId: z.string(),
  role: memberRoleSchema,
  displayName: z.string().nullable(),
  creator: z.boolean(),
  avatarUrl: z.string().optional(),
  joinedAt: z.string(),
});

export const memberListSchema = z.object({ members: z.array(memberSchema) });

const inviteStatusSchema = z.enum(["pending", "accepted", "revoked", "expired"]);

const inviteSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  status: inviteStatusSchema,
  expiresAt: z.string(),
  createdAt: z.string(),
});

export const inviteListSchema = z.object({ invites: z.array(inviteSchema) });

export const createdInviteSchema = inviteSchema.extend({
  token: z.string(),
  emailed: z.boolean().optional().catch(false),
});

export const invitePreviewSchema = z.object({
  status: inviteStatusSchema,
  campaignName: z.string().optional(),
  campaignDescription: z.string().optional(),
  coverUrl: z.string().optional(),
  players: z.number().optional(),
  nextSessionAt: z.string().optional(),
  invitedBy: z.string().nullable().optional(),
  invitedByAvatarUrl: z.string().optional(),
  expiresAt: z.string().optional(),
  emailHint: z.string().nullable().optional(),
});

export const acceptedInviteSchema = z.object({
  campaignId: z.string(),
  alreadyMember: z.boolean(),
});
