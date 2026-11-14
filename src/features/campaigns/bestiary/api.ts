import { z } from "zod";
import { campaignBestiarySchema, campaignEntryCopySchema } from "@/features/archive/schema";
import { apiFetch } from "@/lib/api/client";

export type CampaignEntryKind = "creatures" | "objects";

const nothing = z.unknown();
const base = (campaignId: string) => `/campaigns/${campaignId}/bestiary`;

export function getCampaignBestiary(campaignId: string) {
  return apiFetch(base(campaignId), campaignBestiarySchema);
}

export function createCampaignEntry(campaignId: string, kind: CampaignEntryKind, name: string) {
  return apiFetch(`${base(campaignId)}/${kind}`, campaignEntryCopySchema, {
    method: "POST",
    body: { name },
  });
}

export async function linkCampaignEntry(campaignId: string, kind: CampaignEntryKind, id: string) {
  await apiFetch(`${base(campaignId)}/${kind}/links`, nothing, { method: "POST", body: { id } });
}

export async function unlinkCampaignEntry(campaignId: string, kind: CampaignEntryKind, id: string) {
  await apiFetch(`${base(campaignId)}/${kind}/links/${id}`, nothing, { method: "DELETE" });
}

export function detachCampaignEntry(campaignId: string, kind: CampaignEntryKind, id: string) {
  return apiFetch(`${base(campaignId)}/${kind}/${id}/detach`, campaignEntryCopySchema, {
    method: "POST",
  });
}
