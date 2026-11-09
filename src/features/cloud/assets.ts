import { signAssets, uploadAsset } from "@/features/archive/api";
import { extensionOf, toDataUrl } from "@/features/tabletop/editor/imageFiles";
import { collectImages, imageKey } from "@/features/tabletop/editor/images";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import type { TabletopDocument } from "@/types/tabletop";
import { collectAssetIds, fromAssetRefs, toAssetRefs } from "./assetRefs";
import { readKnownAssets, writeKnownAssets } from "./memory";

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

async function assetIdFor(image: string, known: Map<string, string>, userId: string) {
  const cached = assetIdByImage.get(image);
  if (cached) {
    return cached;
  }
  const key = await imageKey(image);
  let id = known.get(key);
  if (!id) {
    const blob = await (await fetch(image)).blob();
    id = (await uploadAsset(blob, `${key}.${extensionOf(blob)}`)).id;
    known.set(key, id);
    writeKnownAssets(userId, known);
  }
  assetIdByImage.set(image, id);
  return id;
}

export async function prepareSnapshot(document: TabletopDocument, userId: string) {
  const known = readKnownAssets(userId);
  for (const image of collectImages(document)) {
    await assetIdFor(image, known, userId);
  }
  return toAssetRefs(document, (image) => assetIdByImage.get(image));
}

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download ${response.status}`);
  }
  return toDataUrl(await response.blob());
}

export async function resolveSnapshot(snapshot: unknown, userId: string) {
  const ids = collectAssetIds(snapshot);
  const images = new Map<string, string>();
  for (let start = 0; start < ids.length; start += SIGN_BATCH) {
    const { assets } = await signAssets(ids.slice(start, start + SIGN_BATCH));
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

  const known = readKnownAssets(userId);
  for (const [id, image] of images) {
    known.set(await imageKey(image), id);
    assetIdByImage.set(image, id);
  }
  writeKnownAssets(userId, known);
  return normalizeTabletopDocument(fromAssetRefs(snapshot, (id) => images.get(id)));
}

export async function imageOfAsset(assetId: string): Promise<string | null> {
  const { assets } = await signAssets([assetId]);
  const url = assets[0]?.url;
  if (!url) {
    return null;
  }
  const image = await download(url);
  assetIdByImage.set(image, assetId);
  return image;
}
