import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import type { TabletopDocument } from "@/types/tabletop";

const MAX_IMPORT_BYTES = 200 * 1024 * 1024;

export class DocumentFileError extends Error {}

export function exportFileName(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "mesa"}.dicenode.json`;
}

export function downloadDocument(document: TabletopDocument): void {
  const blob = new Blob([JSON.stringify(document)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = exportFileName(document.title);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function readDocumentFile(file: File): Promise<TabletopDocument> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new DocumentFileError("O arquivo passa de 200 MB.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new DocumentFileError(`${file.name} não é um JSON de mesa.`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new DocumentFileError(`${file.name} não é um JSON de mesa.`);
  }
  return normalizeTabletopDocument(parsed);
}
