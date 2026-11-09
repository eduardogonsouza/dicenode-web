import type { z } from "zod";
import type * as schema from "@/features/campaigns/schema";

export type Campaign = z.output<typeof schema.campaignSchema>;
export type Tabletop = z.output<typeof schema.tabletopSchema>;
export type MemberRole = z.output<typeof schema.memberRoleSchema>;
export type CampaignMember = z.output<typeof schema.memberSchema>;
export type CampaignInvite = z.output<typeof schema.inviteSchema>;
export type CreatedInvite = z.output<typeof schema.createdInviteSchema>;
export type InvitePreview = z.output<typeof schema.invitePreviewSchema>;
export type AcceptedInvite = z.output<typeof schema.acceptedInviteSchema>;

export interface CampaignDraft {
  name: string;
  description: string | null;
}

export interface TrashedItem {
  id: string;
  name: string;
  deletedAt: string | null;
}
