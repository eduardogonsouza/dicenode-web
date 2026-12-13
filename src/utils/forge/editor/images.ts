import { signAssets } from "@/api/archive";
import { uploadImage } from "@/hooks/archive/queries";
import { assetIdOf, collectSources, resolveSources } from "@/utils/forge/design";
import { MAX_DOCUMENT_SIDE } from "@/utils/forge/design";
import type { ForgeDesign } from "@/types/forge";

export type AssetRegistry = Map<string, string>;

const cache = new Map<string, Promise<HTMLImageElement>>();

export function loadImageForCanvas(src: string): Promise<HTMLImageElement> {
  let pending = cache.get(src);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      if (!src.startsWith("blob:")) {
        image.crossOrigin = "anonymous";
      }
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => {
        cache.delete(src);
        reject(new Error("forge-image"));
      };
      image.src = src;
    });
    cache.set(src, pending);
  }
  return pending;
}

export async function uploadCanvasImage(
  file: File,
  registry: AssetRegistry,
): Promise<{ blobUrl: string; assetId: string }> {
  const uploaded = await uploadImage(file, MAX_DOCUMENT_SIDE);
  const blobUrl = URL.createObjectURL(uploaded.blob);
  registry.set(blobUrl, uploaded.assetId);
  return { blobUrl, assetId: uploaded.assetId };
}

async function downloadAsBlobUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return null;
    }
    return URL.createObjectURL(await response.blob());
  } catch {
    return null;
  }
}

export async function resolveDesignAssets(
  design: ForgeDesign,
  campaignId: string,
  registry: AssetRegistry,
): Promise<{ design: ForgeDesign; missing: number }> {
  const ids = [...new Set(collectSources(design).flatMap((src) => assetIdOf(src) ?? []))];
  const urlByAsset = new Map<string, string>();
  if (ids.length) {
    const signed = await signAssets(ids, campaignId).catch(() => null);
    const downloads = await Promise.all(
      (signed?.assets ?? []).map(async (asset) => {
        const blobUrl = asset.url ? await downloadAsBlobUrl(asset.url) : null;
        return [asset.id.toLowerCase(), blobUrl] as const;
      }),
    );
    for (const [assetId, blobUrl] of downloads) {
      if (blobUrl) {
        urlByAsset.set(assetId, blobUrl);
        registry.set(blobUrl, assetId);
      }
    }
  }
  return resolveSources(design, urlByAsset);
}

export function releaseRegistry(registry: AssetRegistry): void {
  for (const blobUrl of registry.keys()) {
    URL.revokeObjectURL(blobUrl);
  }
  registry.clear();
}
