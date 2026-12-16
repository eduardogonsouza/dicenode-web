import { signAssets, uploadAsset } from "@/api/archive";
import { signTabletopAssets } from "@/api/live";
import { extensionOf, toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { migrateToV3, normalizeTabletopDocument, sha256Hex } from "@/utils/tabletop/model/schema";
import type { TabletopDocument } from "@/types/tabletop";
import { assetLinksEpoch, forgetAssetById, linkAsset, linkedAssetId } from "./assetLinks";
import { collectAssetIds, fromAssetRefs, toAssetRefs } from "./assetRefs";
import type { ImageQueue } from "./imageQueue";

const SIGN_BATCH = 500;

const imageByAssetId = new Map<string, string>();
const directUploads = new Map<string, Promise<string>>();
let activeQueue: ImageQueue | null = null;
let imageCacheEpoch = -1;

export function setImageQueue(queue: ImageQueue | null): void {
  activeQueue = queue;
}

function syncedImageCache() {
  const current = assetLinksEpoch();
  if (imageCacheEpoch !== current) {
    imageByAssetId.clear();
    imageCacheEpoch = current;
  }
  return imageByAssetId;
}

export function knownAssetId(key: string): string | undefined {
  return linkedAssetId(key);
}

export class MissingAssetsError extends Error {
  constructor(count: number) {
    super(`${count} imagem(ns) desta mesa não puderam ser baixadas.`);
    this.name = "MissingAssetsError";
  }
}

export function uploadImageData(image: string, key: string): Promise<string> {
  let uploading = directUploads.get(key);
  if (!uploading) {
    uploading = (async () => {
      try {
        const blob = await (await fetch(image)).blob();
        const { id } = await uploadAsset(blob, `${key}.${extensionOf(blob)}`);
        return id;
      } finally {
        directUploads.delete(key);
      }
    })();
    directUploads.set(key, uploading);
  }
  return uploading;
}

export async function assetIdFor(image: string) {
  const cache = syncedImageCache();
  const key = await imageKey(image);
  const cached = linkedAssetId(key);
  if (cached) {
    cache.set(cached.toLowerCase(), image);
    return cached;
  }
  activeQueue?.enqueue([{ key, image }]);
  const id = await (activeQueue ? activeQueue.whenUploaded(key) : uploadImageData(image, key));
  linkAsset(key, id);
  cache.set(id.toLowerCase(), image);
  return id;
}

export async function withAssetRefs(
  value: unknown,
  onProgress?: (done: number, total: number) => void,
) {
  const images = [...collectImages(value)];
  const keys = new Map<string, string>();
  for (const [index, image] of images.entries()) {
    onProgress?.(index, images.length);
    const key = await imageKey(image);
    keys.set(image, key);
    await assetIdFor(image);
  }
  onProgress?.(images.length, images.length);
  return toAssetRefs(value, (image) => {
    const key = keys.get(image);
    return key ? linkedAssetId(key) : undefined;
  });
}

const ASSET_IMAGE = "asset:";

export async function prepareSnapshot(
  document: TabletopDocument,
  onProgress?: (done: number, total: number) => void,
) {
  await Promise.all(
    Object.entries(document.images).map(async ([id, dataUrl]) => {
      if (id.startsWith(ASSET_IMAGE)) {
        const key = await imageKey(dataUrl);
        if (!linkedAssetId(key)) {
          linkAsset(key, id.slice(ASSET_IMAGE.length));
        }
      }
    }),
  );
  return withAssetRefs(document, onProgress);
}

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download ${response.status}`);
  }
  return toDataUrl(await response.blob());
}

export const assetOfImage = (dataUrl: string) => linkedAssetId(sha256Hex(dataUrl));

export async function resolveSnapshot(snapshot: unknown, tabletopId?: string) {
  return normalizeTabletopDocument(
    migrateToV3(await resolveAssetRefs(snapshot, tabletopId), assetOfImage),
  );
}

async function signOrForget(batch: string[], tabletopId?: string) {
  const { assets } = await signAssets(batch);
  const signedIds = () =>
    new Set(assets.filter((asset) => asset.url).map((asset) => asset.id.toLowerCase()));
  if (tabletopId) {
    const signed = signedIds();
    const missing = batch.filter((id) => !signed.has(id));
    if (missing.length) assets.push(...(await signTabletopAssets(tabletopId, missing)).assets);
  }
  const signed = signedIds();
  for (const id of batch) {
    if (!signed.has(id)) {
      forgetAssetById(id);
      imageByAssetId.delete(id);
    }
  }
  return assets;
}

export async function forgetDeadAssetLinks(document: TabletopDocument, tabletopId: string) {
  const keys = await Promise.all(collectImages(document).map(imageKey));
  const ids = [
    ...new Set(
      keys.flatMap((key) => {
        const id = linkedAssetId(key);
        return id ? [id.toLowerCase()] : [];
      }),
    ),
  ];
  for (let start = 0; start < ids.length; start += SIGN_BATCH) {
    await signOrForget(ids.slice(start, start + SIGN_BATCH), tabletopId);
  }
}

export async function resolveAssetRefs(value: unknown, tabletopId?: string) {
  const cache = syncedImageCache();
  const ids = collectAssetIds(value).filter((id) => !cache.has(id));
  const images = new Map<string, string>();
  for (let start = 0; start < ids.length; start += SIGN_BATCH) {
    const batch = ids.slice(start, start + SIGN_BATCH);
    const assets = await signOrForget(batch, tabletopId);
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

  await Promise.all(
    [...images].map(async ([id, image]) => {
      cache.set(id, image);
      linkAsset(await imageKey(image), id);
    }),
  );
  return fromAssetRefs(value, (id) => images.get(id) ?? cache.get(id));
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
  const cache = syncedImageCache();
  const { assets } = await signAssets([assetId]);
  const matches = (asset: { id: string }) => asset.id.toLowerCase() === assetId.toLowerCase();
  const url =
    assets.find(matches)?.url ??
    (campaignId ? (await signAssets([assetId], campaignId)).assets.find(matches)?.url : null);
  if (!url) {
    forgetAssetById(assetId);
    cache.delete(assetId.toLowerCase());
    return null;
  }
  const image = await download(url);
  linkAsset(await imageKey(image), assetId);
  cache.set(assetId.toLowerCase(), image);
  return image;
}
