import { z } from "zod";
import { apiFetch } from "@/api/client";
import type { CharacterDraft, CharacterPatch } from "@/types/character";
import { catalogListSchema, characterListSchema, characterSchema } from "@/utils/characters/schema";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";

const nothing = z.unknown();

export async function listCharacters(trash = false) {
  const path = trash ? "/characters?trash=true" : "/characters";
  return (await apiFetch(path, characterListSchema)).characters;
}

export async function listCampaignCharacters(campaignId: string) {
  return (await apiFetch(`/characters?campaignId=${campaignId}`, characterListSchema)).characters;
}

export function getCharacter(id: string) {
  return apiFetch(`/characters/${id}`, characterSchema);
}

export function createCharacter(draft: CharacterDraft<object>) {
  return apiFetch("/characters", characterSchema, { method: "POST", body: draft });
}

export function updateCharacter(id: string, patch: CharacterPatch) {
  return apiFetch(`/characters/${id}`, characterSchema, { method: "PATCH", body: patch });
}

export function deliverCharacter(id: string, campaignId: string, playerId: string) {
  return apiFetch(`/characters/${id}/deliver`, characterSchema, {
    method: "POST",
    body: { campaignId, playerId },
  });
}

export function saveCharacterData(id: string, expectedRevision: number, data: object) {
  return apiFetch(`/characters/${id}/data`, characterSchema, {
    method: "PUT",
    body: { expectedRevision, data },
  });
}

export function patchVitals(id: string, diff: VitalsDiff) {
  return apiFetch(`/characters/${id}/vitals`, characterSchema, { method: "PATCH", body: diff });
}

export function restoreCharacter(id: string) {
  return apiFetch(`/characters/${id}/restore`, characterSchema, { method: "POST" });
}

export async function deleteCharacter(id: string, permanent = false) {
  await apiFetch(`/characters/${id}${permanent ? "?permanent=true" : ""}`, nothing, {
    method: "DELETE",
  });
}

export async function listSystemCatalog(system: string, kind: string | null) {
  const query = new URLSearchParams({ system, ...(kind && { kind }) }).toString();
  return (await apiFetch(`/catalog?${query}`, catalogListSchema)).entries;
}

export async function listCatalog(campaignId: string | null = null) {
  const query = campaignId ? `?campaignId=${campaignId}` : "";
  return (await apiFetch(`/catalog${query}`, catalogListSchema)).entries;
}
