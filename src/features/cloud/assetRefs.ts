import { isStoredImage, mapStrings } from "@/features/tabletop/editor/images";

const ASSET_PREFIX = "asset://";
const ASSET_REF = /^asset:\/\/([0-9a-f-]{36})$/i;

export function assetIdOfRef(text: string): string | null {
  return ASSET_REF.exec(text)?.[1]?.toLowerCase() ?? null;
}

export function collectAssetIds(value: unknown): string[] {
  const found = new Set<string>();
  mapStrings(value, (text) => {
    const id = assetIdOfRef(text);
    if (id) {
      found.add(id);
    }
    return text;
  });
  return [...found];
}

export function toAssetRefs(value: unknown, assetIdOf: (image: string) => string | undefined) {
  return mapStrings(value, (text) => {
    const id = isStoredImage(text) ? assetIdOf(text) : undefined;
    return id ? `${ASSET_PREFIX}${id}` : text;
  });
}

export function fromAssetRefs(value: unknown, imageOf: (assetId: string) => string | undefined) {
  return mapStrings(value, (text) => {
    const id = assetIdOfRef(text);
    return id ? (imageOf(id) ?? text) : text;
  });
}
