import { z } from "zod";
import { apiFetch } from "@/api/client";
import { writeArchive } from "@/api/writeArchive";
import type { CreatureDraft, ObjectItemDraft, TokenItemDraft } from "@/types/archive";
import {
  assetSchema,
  creatureListSchema,
  creatureSchema,
  objectItemListSchema,
  objectItemSchema,
  signedAssetsSchema,
  tokenItemListSchema,
  tokenItemSchema,
} from "@/utils/archive/schema";

const MAX_SIGNED_ASSETS = 500;
const nothing = z.unknown();

export async function listTokenItems() {
  return (await apiFetch("/library/tokens", tokenItemListSchema)).items;
}

export function createTokenItem(draft: TokenItemDraft & { name: string }) {
  return writeArchive("/library/tokens", tokenItemSchema, { method: "POST", body: draft });
}

export function updateTokenItem(id: string, draft: TokenItemDraft) {
  return writeArchive(`/library/tokens/${id}`, tokenItemSchema, { method: "PATCH", body: draft });
}

export async function deleteTokenItem(id: string) {
  await writeArchive(`/library/tokens/${id}`, nothing, { method: "DELETE" });
}

export async function listObjectItems() {
  return (await apiFetch("/library/objects", objectItemListSchema)).items;
}

export function createObjectItem(draft: ObjectItemDraft & { name: string }) {
  return writeArchive("/library/objects", objectItemSchema, { method: "POST", body: draft });
}

export function updateObjectItem(id: string, draft: ObjectItemDraft) {
  return writeArchive(`/library/objects/${id}`, objectItemSchema, { method: "PATCH", body: draft });
}

export async function deleteObjectItem(id: string) {
  await writeArchive(`/library/objects/${id}`, nothing, { method: "DELETE" });
}

export async function listCreatures() {
  return (await apiFetch("/bestiary", creatureListSchema)).creatures;
}

export function getCreature(id: string) {
  return apiFetch(`/bestiary/${id}`, creatureSchema);
}

export function createCreature(draft: CreatureDraft & { name: string }) {
  return writeArchive("/bestiary", creatureSchema, { method: "POST", body: draft });
}

export function updateCreature(id: string, draft: CreatureDraft) {
  return writeArchive(`/bestiary/${id}`, creatureSchema, { method: "PATCH", body: draft });
}

export async function deleteCreature(id: string) {
  await writeArchive(`/bestiary/${id}`, nothing, { method: "DELETE" });
}

export function uploadAsset(blob: Blob, fileName: string) {
  const form = new FormData();
  form.append("file", blob, fileName);
  return apiFetch("/assets/upload", assetSchema, { method: "POST", body: form });
}

export async function signAssets(
  assetIds: string[],
  campaignId: string | null = null,
): Promise<z.output<typeof signedAssetsSchema>> {
  if (assetIds.length > MAX_SIGNED_ASSETS) {
    const [first, rest] = await Promise.all([
      signAssets(assetIds.slice(0, MAX_SIGNED_ASSETS), campaignId),
      signAssets(assetIds.slice(MAX_SIGNED_ASSETS), campaignId),
    ]);
    return { ...first, assets: [...first.assets, ...rest.assets] };
  }
  const path = campaignId ? `/campaigns/${campaignId}/assets/sign` : "/assets/sign";
  return apiFetch(path, signedAssetsSchema, { method: "POST", body: { assetIds } });
}
