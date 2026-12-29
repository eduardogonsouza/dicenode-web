import { loadAudio } from "@/utils/tabletop/editor/persistence";

export type FetchSoundFile = (id: string, asset: string | null) => Promise<Blob | null>;

const urls = new Map<string, Promise<string | null>>();

export function soundFileUrl(
  id: string,
  asset: string | null,
  fetchMissing?: FetchSoundFile,
): Promise<string | null> {
  const known = urls.get(id);
  if (known) {
    return known;
  }
  const opening = (async () => {
    const blob =
      (await loadAudio(id).catch(() => null)) ?? (await fetchMissing?.(id, asset)) ?? null;
    return blob && URL.createObjectURL(blob);
  })().catch(() => null);
  urls.set(id, opening);
  void opening.then((url) => {
    if (!url) {
      urls.delete(id);
    }
  });
  return opening;
}
