import { z } from "zod";
import { campaignBestiarySchema, campaignEntryCopySchema } from "@/utils/archive/schema";
import { apiFetch } from "@/api/client";
import { writeArchive } from "@/api/writeArchive";

export type CampaignEntryKind = "creatures" | "objects";

const nothing = z.unknown();
const base = (campaignId: string) => `/campaigns/${campaignId}/bestiary`;

export function getCampaignBestiary(campaignId: string) {
  return apiFetch(base(campaignId), campaignBestiarySchema);
}

interface NewCampaignEntry {
  name: string;
  data?: Record<string, unknown>;
}

export function createCampaignEntry(
  campaignId: string,
  kind: CampaignEntryKind,
  entry: NewCampaignEntry,
) {
  return writeArchive(`${base(campaignId)}/${kind}`, campaignEntryCopySchema, {
    method: "POST",
    body: entry,
  });
}

export async function linkCampaignEntry(campaignId: string, kind: CampaignEntryKind, id: string) {
  await writeArchive(`${base(campaignId)}/${kind}/links`, nothing, {
    method: "POST",
    body: { id },
  });
}

export async function unlinkCampaignEntry(campaignId: string, kind: CampaignEntryKind, id: string) {
  await writeArchive(`${base(campaignId)}/${kind}/links/${id}`, nothing, { method: "DELETE" });
}

export function detachCampaignEntry(campaignId: string, kind: CampaignEntryKind, id: string) {
  return writeArchive(`${base(campaignId)}/${kind}/${id}/detach`, campaignEntryCopySchema, {
    method: "POST",
  });
}
