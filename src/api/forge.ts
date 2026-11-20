import { z } from "zod";
import { apiFetch } from "@/api/client";
import { forgeDocumentSchema, forgeListSchema } from "@/utils/forge/schema";

function forgePath(tabletopId: string) {
  return `/tabletops/${tabletopId}/forge`;
}

export function listForge(tabletopId: string) {
  return apiFetch(forgePath(tabletopId), forgeListSchema);
}

export function uploadForgeDocument(tabletopId: string, file: File, title?: string) {
  const body = new FormData();
  body.append("file", file);
  if (title?.trim()) {
    body.append("title", title.trim());
  }
  return apiFetch(forgePath(tabletopId), forgeDocumentSchema, { method: "POST", body });
}

export function renameForgeDocument(tabletopId: string, documentId: string, title: string) {
  return apiFetch(`${forgePath(tabletopId)}/${documentId}`, forgeDocumentSchema, {
    method: "PATCH",
    body: { title },
  });
}

export async function deleteForgeDocument(tabletopId: string, documentId: string) {
  await apiFetch(`${forgePath(tabletopId)}/${documentId}`, z.unknown(), { method: "DELETE" });
}
