import { apiFetch } from "@/api/client";
import type { RollRequest } from "@/types/dice";
import { rollListSchema, rollRecordSchema } from "@/utils/dice/schema";

export function rollForCharacter(characterId: string, request: RollRequest) {
  return apiFetch(`/characters/${characterId}/rolls`, rollRecordSchema, {
    method: "POST",
    body: request,
  });
}

export async function listCharacterRolls(characterId: string) {
  return (await apiFetch(`/characters/${characterId}/rolls`, rollListSchema)).rolls;
}

export async function listCampaignRolls(campaignId: string) {
  return (await apiFetch(`/campaigns/${campaignId}/rolls`, rollListSchema)).rolls;
}
