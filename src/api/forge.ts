import { z } from "zod";
import { apiFetch } from "@/api/client";
import { forgeDocumentSchema, forgeListSchema } from "@/utils/forge/schema";
import { parseDesign } from "@/utils/forge/design";
import type { ForgeDesign } from "@/types/forge";

type ForgeTarget = { campaignId: string } | { tabletopId: string };

export function forgePath(target: ForgeTarget) {
  return "campaignId" in target
    ? `/campaigns/${target.campaignId}/forge`
    : `/tabletops/${target.tabletopId}/forge`;
}

export function listForge(path: string) {
  return apiFetch(path, forgeListSchema);
}

export function uploadForgeDocument(path: string, file: File, shared: boolean) {
  const body = new FormData();
  body.append("file", file);
  body.append("shared", String(shared));
  return apiFetch(path, forgeDocumentSchema, { method: "POST", body });
}

export function updateForgeDocument(
  path: string,
  documentId: string,
  patch: { title?: string; shared?: boolean },
) {
  return apiFetch(`${path}/${documentId}`, forgeDocumentSchema, {
    method: "PATCH",
    body: patch,
  });
}

const imageName = (image: Blob) => {
  if (image.type === "image/webp") {
    return "documento.webp";
  }
  if (image.type === "image/jpeg") {
    return "documento.jpg";
  }
  return "documento.png";
};

const designBlob = (design: ForgeDesign) =>
  new Blob([JSON.stringify(design)], { type: "application/json" });

export function createForgeDesign(
  path: string,
  input: { image: Blob; design: ForgeDesign; title: string },
) {
  const body = new FormData();
  body.append("file", input.image, imageName(input.image));
  body.append("design", designBlob(input.design), "camadas.json");
  body.append("title", input.title.trim());
  body.append("shared", "false");
  return apiFetch(path, forgeDocumentSchema, { method: "POST", body });
}

export function replaceForgeDesign(
  path: string,
  documentId: string,
  input: { image: Blob; design: ForgeDesign; revision: number },
) {
  const body = new FormData();
  body.append("file", input.image, imageName(input.image));
  body.append("design", designBlob(input.design), "camadas.json");
  body.append("revision", String(input.revision));
  return apiFetch(`${path}/${documentId}`, forgeDocumentSchema, { method: "PUT", body });
}

export async function fetchForgeDesign(url: string): Promise<ForgeDesign> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download ${response.status}`);
  }
  const design = parseDesign(await response.json());
  if (!design) {
    throw new Error("forge-invalid-design");
  }
  return design;
}

export async function deleteForgeDocument(path: string, documentId: string) {
  await apiFetch(`${path}/${documentId}`, z.unknown(), { method: "DELETE" });
}
