import { skipToken, useQuery } from "@tanstack/react-query";
import { encodeImageFile, extensionOf } from "@/utils/tabletop/editor/imageFiles";
import {
  listCreatures,
  listObjectItems,
  listTokenItems,
  signAssets,
  uploadAsset,
} from "@/api/archive";
import { useAssetScope } from "@/hooks/archive/assetScope";
import { campaignArchiveKey } from "@/utils/archive/cacheKey";

const SIGN_MARGIN_SECONDS = 60;

export const archiveKeys = {
  tokens: ["archive", "tokens"],
  objects: ["archive", "objects"],
  creatures: ["archive", "creatures"],
  campaign: campaignArchiveKey,
  assets: (scope: string | null, ids: string[]) => ["assets", scope ?? "own", ...ids],
} as const;

export function useTokenItems(enabled = true) {
  return useQuery({ queryKey: archiveKeys.tokens, queryFn: listTokenItems, enabled });
}

export function useObjectItems(enabled = true) {
  return useQuery({ queryKey: archiveKeys.objects, queryFn: listObjectItems, enabled });
}

export function useCreatures(enabled = true) {
  return useQuery({ queryKey: archiveKeys.creatures, queryFn: listCreatures, enabled });
}

export function useAssetUrls(assetIds: (string | null)[]) {
  const scope = useAssetScope();
  const ids = [...new Set(assetIds.filter((id): id is string => Boolean(id)))].sort();
  const signed = useQuery({
    queryKey: archiveKeys.assets(scope, ids),
    queryFn:
      ids.length > 0
        ? async () => {
            const { assets, expiresInSeconds } = await signAssets(ids, scope);
            return {
              urls: new Map(assets.flatMap((asset) => (asset.url ? [[asset.id, asset.url]] : []))),
              freshFor: Math.max(30, expiresInSeconds - SIGN_MARGIN_SECONDS) * 1000,
            };
          }
        : skipToken,
    staleTime: (query) => query.state.data?.freshFor ?? 0,
    refetchInterval: (query) => query.state.data?.freshFor ?? false,
  });
  return signed.data?.urls ?? new Map<string, string>();
}

export async function uploadImage(file: File, maxSize: number) {
  const image = await encodeImageFile(file, maxSize);
  const asset = await uploadAsset(image.blob, `${image.name}.${extensionOf(image.blob)}`);
  return { ...image, assetId: asset.id };
}
