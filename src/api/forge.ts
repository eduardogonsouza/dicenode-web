import { z } from "zod";
import { apiFetch } from "@/api/client";
import { forgeDocumentSchema, forgeListSchema } from "@/utils/forge/schema";

/** A forge is read from its campaign (the master's menu) or from one of its tables. */
export type ForgeTarget = { campaignId: string } | { tabletopId: string };

export function forgePath(target: ForgeTarget) {
  return "campaignId" in target
    ? `/campaigns/${target.campaignId}/forge`
    : `/tabletops/${target.tabletopId}/forge`;
}

export function listForge(path: string) {
  return apiFetch(path, forgeListSchema);
}

export function uploadForgeDocument(path: string, file: File, title?: string) {
  const body = new FormData();
  body.append("file", file);
  if (title?.trim()) {
    body.append("title", title.trim());
  }
  return apiFetch(path, forgeDocumentSchema, { method: "POST", body });
}

export function renameForgeDocument(path: string, documentId: string, title: string) {
  return apiFetch(`${path}/${documentId}`, forgeDocumentSchema, {
    method: "PATCH",
    body: { title },
  });
}

export async function deleteForgeDocument(path: string, documentId: string) {
  await apiFetch(`${path}/${documentId}`, z.unknown(), { method: "DELETE" });
}
