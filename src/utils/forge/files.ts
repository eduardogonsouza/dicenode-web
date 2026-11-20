import type { ForgeDocument, ForgeKind } from "@/types/forge";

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
  return `${decimals.format(bytes / (1024 * 1024))} MB`;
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

/** Documents the viewer has not opened yet, newest first. */
export function unseenCount(documents: readonly ForgeDocument[], seenAt: string | null): number {
  if (seenAt === null) {
    return documents.length;
  }
  const since = Date.parse(seenAt);
  return documents.filter((document) => Date.parse(document.createdAt) > since).length;
}
