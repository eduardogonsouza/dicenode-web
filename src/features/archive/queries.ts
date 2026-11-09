import { skipToken, useQuery } from "@tanstack/react-query";
import { encodeImageFile, extensionOf } from "@/features/tabletop/editor/imageFiles";
import { listCreatures, listObjectItems, listTokenItems, signAssets, uploadAsset } from "./api";

const SIGN_MARGIN_SECONDS = 60;

export const archiveKeys = {
  tokens: ["archive", "tokens"],
  objects: ["archive", "objects"],
  creatures: ["archive", "creatures"],
  assets: (ids: string[]) => ["assets", ...ids],
} as const;

export function useTokenItems() {
  return useQuery({ queryKey: archiveKeys.tokens, queryFn: listTokenItems });
}

export function useObjectItems() {
  return useQuery({ queryKey: archiveKeys.objects, queryFn: listObjectItems });
}

export function useCreatures() {
  return useQuery({ queryKey: archiveKeys.creatures, queryFn: listCreatures });
}

export function useAssetUrls(assetIds: (string | null)[]) {
  const ids = [...new Set(assetIds.filter((id): id is string => Boolean(id)))].sort();
  const signed = useQuery({
    queryKey: archiveKeys.assets(ids),
    queryFn:
      ids.length > 0
        ? async () => {
            const { assets, expiresInSeconds } = await signAssets(ids);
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
