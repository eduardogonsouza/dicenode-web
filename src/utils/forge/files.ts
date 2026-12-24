import { encodeImageFile, extensionOf } from "@/utils/tabletop/editor/imageFiles";
import type { DocumentOrder, ForgeDocument, ForgeKind } from "@/types/forge";
import type { BrowseFacet, BrowseOrderOption } from "@/types/browse";

export const FORGE_ACCEPT =
  ".pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif,.txt,text/plain,.md,.markdown,text/markdown";

const KIND_LABEL: Record<ForgeKind, string> = {
  pdf: "PDF",
  image: "Imagem",
  text: "Texto",
  markdown: "Markdown",
};

const decimals = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function kindLabel(kind: ForgeKind): string {
  return KIND_LABEL[kind];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${decimals.format(bytes / 1024)} KB`;
  }
  if (bytes < 1024 ** 3) {
    return `${decimals.format(bytes / 1024 ** 2)} MB`;
  }
  return `${decimals.format(bytes / 1024 ** 3)} GB`;
}

export function looksSupported(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    /\.(pdf|png|jpe?g|webp|gif|txt|md|markdown)$/.test(name) ||
    [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "text/plain",
    ].includes(file.type)
  );
}

const COMPACTABLE = /^image\/jpeg$/;

export async function compactForgeImage(file: File): Promise<File> {
  if (!COMPACTABLE.test(file.type)) {
    return file;
  }
  try {
    const { blob } = await encodeImageFile(file, Number.POSITIVE_INFINITY, "image/jpeg");
    if (blob.size >= file.size) {
      return file;
    }
    const stem = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${stem}.${extensionOf(blob)}`, { type: blob.type });
  } catch {
    return file;
  }
}

export function unseenCount(documents: readonly ForgeDocument[], seenAt: string | null): number {
  if (seenAt === null) {
    return documents.length;
  }
  const since = Date.parse(seenAt);
  return documents.filter((document) => Date.parse(document.createdAt) > since).length;
}

export const DOCUMENT_ORDERS: readonly BrowseOrderOption<DocumentOrder>[] = [
  { value: "recentes", label: "Mais recentes" },
  { value: "nome", label: "Nome" },
];

export const DOCUMENT_FACETS: readonly BrowseFacet<ForgeDocument>[] = [
  {
    key: "tipo",
    label: "Tipo",
    valueOf: (document) => document.kind,
    labelOf: (value) => KIND_LABEL[value as ForgeKind] ?? value,
    order: Object.keys(KIND_LABEL),
  },
];

export function sortDocuments(
  documents: readonly ForgeDocument[],
  order: DocumentOrder,
): ForgeDocument[] {
  return documents.toSorted((left, right) =>
    order === "nome"
      ? left.title.localeCompare(right.title, "pt-BR")
      : Date.parse(right.createdAt) - Date.parse(left.createdAt),
  );
}

const FILE_EXTENSION: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "text/markdown": "md",
};

export async function downloadForgeFile({ title, url, contentType }: ForgeDocument) {
  if (!url) throw new Error("forge-file");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download ${response.status}`);
  const local = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = local;
  link.download = `${fileSlug(title)}.${FILE_EXTENSION[contentType] ?? "txt"}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(local), 0);
}

export function fileSlug(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "documento"
  );
}
