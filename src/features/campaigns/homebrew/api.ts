import { z } from "zod";
import { catalogEntrySchema } from "@/features/characters/schema";
import { apiFetch } from "@/lib/api/client";
import type { HomebrewDraft } from "@/types/homebrew";

const nothing = z.unknown();
const base = (campaignId: string) => `/campaigns/${campaignId}/homebrew`;

export function createHomebrew(campaignId: string, draft: HomebrewDraft) {
  return apiFetch(base(campaignId), catalogEntrySchema, { method: "POST", body: draft });
}

export function updateHomebrew(campaignId: string, id: string, draft: Omit<HomebrewDraft, "kind">) {
  return apiFetch(`${base(campaignId)}/${id}`, catalogEntrySchema, {
    method: "PATCH",
    body: draft,
  });
}

export async function deleteHomebrew(campaignId: string, id: string) {
  await apiFetch(`${base(campaignId)}/${id}`, nothing, { method: "DELETE" });
}
