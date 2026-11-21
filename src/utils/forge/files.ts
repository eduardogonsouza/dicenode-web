import { encodeImageFile, extensionOf, MAP_SIZE } from "@/utils/tabletop/editor/imageFiles";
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

const COMPACTABLE = /^image\/(png|jpeg|webp)$/;

export async function compactForgeImage(file: File): Promise<File> {
  if (!COMPACTABLE.test(file.type)) {
    return file;
  }
  try {
    const { blob } = await encodeImageFile(file, MAP_SIZE, "image/jpeg");
    if (blob.size >= file.size) {
      return file;
    }
    const stem = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${stem}.${extensionOf(blob)}`, { type: blob.type });
  } catch {
    return file;
  }
}

/** Documents the viewer has not opened yet, newest first. */
export function unseenCount(documents: readonly ForgeDocument[], seenAt: string | null): number {
  if (seenAt === null) {
    return documents.length;
  }
  const since = Date.parse(seenAt);
  return documents.filter((document) => Date.parse(document.createdAt) > since).length;
}
