import { useState } from "react";
import { toast } from "sonner";
import { signAssets } from "@/api/archive";
import type { RawItem, TransferKind } from "@/types/transfer";
import { plural } from "@/utils/format";
import { download, slugOf } from "@/utils/tabletop/editor/documentFiles";
import { toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import { MAX_TRANSFER_BYTES, transferText } from "@/utils/transfer/file";
import { imageIdsOf } from "@/utils/transfer/images";

const IDS_PER_REQUEST = 500;
const DOWNLOADS_AT_ONCE = 3;

export type ImageScopes = readonly (string | null)[];

async function signedLinks(ids: readonly string[], scopes: ImageScopes) {
  const links = new Map<string, string>();
  for (const campaignId of new Set(scopes)) {
    const missing = ids.filter((id) => !links.has(id));
    for (let start = 0; start < missing.length; start += IDS_PER_REQUEST) {
      const signed = await signAssets(
        missing.slice(start, start + IDS_PER_REQUEST),
        campaignId,
      ).catch(() => null);
      for (const { id, url } of signed?.assets ?? []) {
        if (url) links.set(id, url);
      }
    }
  }
  return links;
}

async function fetchImage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    return response.ok ? await toDataUrl(await response.blob()) : null;
  } catch {
    return null;
  }
}

async function collectImages(ids: readonly string[], scopes: ImageScopes) {
  const images = new Map<string, string>();
  const waiting = [...(await signedLinks(ids, scopes))];
  const fetchNext = async (): Promise<void> => {
    const link = waiting.shift();
    if (!link) return;
    const [id, url] = link;
    const dataUrl = await fetchImage(url);
    if (dataUrl) images.set(id, dataUrl);
    return fetchNext();
  };
  await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, fetchNext));
  return images;
}

export function useJsonDownload(kind: TransferKind, scopes: ImageScopes) {
  const [busy, setBusy] = useState(false);

  async function save(items: readonly RawItem[], title: string) {
    setBusy(true);
    try {
      const ids = imageIdsOf(items);
      const images = await collectImages(ids, scopes);
      const blob = new Blob([transferText(kind, items, images)], { type: "application/json" });
      download(blob, `${slugOf(title, kind)}.${kind}.dicenode.json`);
      const missing = ids.length - images.size;
      if (missing > 0) toast.warning(`Baixado sem ${plural(missing, "imagem", "imagens")}.`);
      if (blob.size > MAX_TRANSFER_BYTES) {
        toast.warning("O arquivo passou de 200 MB e não abre de volta. Baixe um item por vez.");
      }
    } catch {
      toast.error("Não deu para montar o arquivo. Tente baixar menos itens.");
    } finally {
      setBusy(false);
    }
  }

  return (label: string, itemsOf: () => readonly RawItem[], title: string) => ({
    label: busy ? "Baixando…" : label,
    onSelect: () => {
      if (!busy) void save(itemsOf(), title);
    },
  });
}
