import { signAssets, uploadAsset } from "@/api/archive";
import { signTabletopAssets } from "@/api/live";
import { extensionOf, toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { TabletopDocument } from "@/types/tabletop";
import { collectAssetIds, fromAssetRefs, toAssetRefs } from "./assetRefs";

const SIGN_BATCH = 500;

const assetIdByImage = new Map<string, string>();

export function knownAssetId(image: string): string | undefined {
  return assetIdByImage.get(image);
}

export class MissingAssetsError extends Error {
  constructor(count: number) {
    super(`${count} imagem(ns) desta mesa não puderam ser baixadas.`);
    this.name = "MissingAssetsError";
  }
}

export async function assetIdFor(image: string) {
  const cached = assetIdByImage.get(image);
  if (cached) {
    return cached;
  }
  const key = await imageKey(image);
  const blob = await (await fetch(image)).blob();
  const { id } = await uploadAsset(blob, `${key}.${extensionOf(blob)}`);
  assetIdByImage.set(image, id);
  return id;
}

export async function withAssetRefs(
  value: unknown,
  onProgress?: (done: number, total: number) => void,
) {
  const images = [...collectImages(value)];
  for (const [index, image] of images.entries()) {
    onProgress?.(index, images.length);
    await assetIdFor(image);
  }
  onProgress?.(images.length, images.length);
  return toAssetRefs(value, (image) => assetIdByImage.get(image));
}

export function prepareSnapshot(
  document: TabletopDocument,
  onProgress?: (done: number, total: number) => void,
) {
  return withAssetRefs(document, onProgress);
}

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download ${response.status}`);
  }
  return toDataUrl(await response.blob());
}

export async function resolveSnapshot(snapshot: unknown, tabletopId?: string) {
  return normalizeTabletopDocument(await resolveAssetRefs(snapshot, tabletopId));
}

export async function resolveAssetRefs(value: unknown, tabletopId?: string) {
  const known = new Map([...assetIdByImage].map(([image, id]) => [id, image]));
  const ids = collectAssetIds(value).filter((id) => !known.has(id));
  const images = new Map<string, string>();
  for (let start = 0; start < ids.length; start += SIGN_BATCH) {
    const batch = ids.slice(start, start + SIGN_BATCH);
    const { assets } = await signAssets(batch);
    if (tabletopId) {
      const signed = new Set(
        assets.filter((asset) => asset.url).map((asset) => asset.id.toLowerCase()),
      );
      const missing = batch.filter((id) => !signed.has(id));
      if (missing.length) assets.push(...(await signTabletopAssets(tabletopId, missing)).assets);
    }
    await Promise.all(
      assets.map(async (asset) => {
        if (asset.url) {
          images.set(asset.id.toLowerCase(), await download(asset.url).catch(() => ""));
        }
      }),
    );
  }
  const missing = ids.filter((id) => !images.get(id));
  if (missing.length > 0) {
    throw new MissingAssetsError(missing.length);
  }

  for (const [id, image] of images) {
    assetIdByImage.set(image, id);
  }
  return fromAssetRefs(value, (id) => images.get(id) ?? known.get(id));
}

export async function tokenVariantImages(ids: readonly string[], campaignId: string | null) {
  return Promise.all(
    ids.map(async (id) => {
      const image = await imageOfAsset(id, campaignId);
      if (!image) throw new Error("Não deu para carregar uma variante do token.");
      return image;
    }),
  );
}

export async function imageOfAsset(
  assetId: string,
  campaignId: string | null = null,
): Promise<string | null> {
  const { assets } = await signAssets([assetId]);
  const matches = (asset: { id: string }) => asset.id.toLowerCase() === assetId.toLowerCase();
  const url =
    assets.find(matches)?.url ??
    (campaignId ? (await signAssets([assetId], campaignId)).assets.find(matches)?.url : null);
  if (!url) {
    return null;
  }
  const image = await download(url);
  assetIdByImage.set(image, assetId);
  return image;
}
