import type { z } from "zod";
import type * as schema from "@/utils/campaigns/schema";

export type Campaign = z.output<typeof schema.campaignSchema>;
export type CampaignSession = z.output<typeof schema.sessionSchema>;
export type CampaignTask = z.output<typeof schema.taskSchema>;
export type Tabletop = z.output<typeof schema.tabletopSchema>;
export type MemberRole = z.output<typeof schema.memberRoleSchema>;
export type CampaignMember = z.output<typeof schema.memberSchema>;
export type CreatedInvite = z.output<typeof schema.createdInviteSchema>;
export type InvitePreview = z.output<typeof schema.invitePreviewSchema>;

export interface CampaignDraft {
  name: string;
  description: string | null;
  resource?: NonNullable<Campaign["resource"]>;
  rules?: Record<string, string>;
  system?: string;
}

export interface TrashedItem {
  id: string;
  name: string;
  deletedAt: string | null;
}
