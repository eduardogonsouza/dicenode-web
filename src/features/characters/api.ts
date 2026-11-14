import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import type { CharacterData } from "@/types/character";
import type { CharacterDraft, CharacterPatch } from "@/types/characters";
import { catalogListSchema, characterListSchema, characterSchema } from "./schema";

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

export function createCharacter(draft: CharacterDraft) {
  return apiFetch("/characters", characterSchema, { method: "POST", body: draft });
}

export function updateCharacter(id: string, patch: CharacterPatch) {
  return apiFetch(`/characters/${id}`, characterSchema, { method: "PATCH", body: patch });
}

export function saveCharacterData(id: string, expectedRevision: number, data: CharacterData) {
  return apiFetch(`/characters/${id}/data`, characterSchema, {
    method: "PUT",
    body: { expectedRevision, data },
  });
}

export function restoreCharacter(id: string) {
  return apiFetch(`/characters/${id}/restore`, characterSchema, { method: "POST" });
}

export async function deleteCharacter(id: string, permanent = false) {
  await apiFetch(`/characters/${id}${permanent ? "?permanent=true" : ""}`, nothing, {
    method: "DELETE",
  });
}

export async function listCatalog(campaignId: string | null = null) {
  const query = campaignId ? `?campaignId=${campaignId}` : "";
  return (await apiFetch(`/catalog${query}`, catalogListSchema)).entries;
}
