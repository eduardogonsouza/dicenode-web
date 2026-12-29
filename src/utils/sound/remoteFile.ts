import { signAssets } from "@/api/archive";
import { signTabletopAssets } from "@/api/live";
import type { FetchSoundFile } from "@/utils/sound/files";
import { restoreAudioFile } from "@/utils/tabletop/editor/persistence";

export function masterSoundFetcher(tabletopId: string | null): FetchSoundFile {
  return async (id, asset) => {
    const blob = asset && (await downloadSound(tabletopId, asset));
    if (!blob) {
      return null;
    }
    await restoreAudioFile(id, blob).catch(() => undefined);
    return blob;
  };
}

export async function downloadSound(
  tabletopId: string | null,
  assetId: string,
): Promise<Blob | null> {
  const { assets } = tabletopId
    ? await signTabletopAssets(tabletopId, [assetId])
    : await signAssets([assetId]);
  const url = assets[0]?.url;
  if (!url) {
    return null;
  }
  const response = await fetch(url);
  return response.ok ? response.blob() : null;
}
