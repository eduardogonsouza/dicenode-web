import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { uploadAsset } from "@/api/archive";
import { ApiError } from "@/api/http";
import { saveAccountSound } from "@/api/sounds";
import { accountSoundsKey } from "@/hooks/archive/useAccountSounds";
import type { EditorStore } from "@/types/editor";
import type { AudioLibraryItem } from "@/types/tabletop";
import { isPermanentUploadError } from "@/utils/cloud/imageQueue";
import { compressSound } from "@/utils/sound/compress";
import { soundExtension } from "@/utils/sound/soundFile";
import { loadAudio } from "@/utils/tabletop/editor/persistence";
import { withStoredSound } from "@/utils/tabletop/model/sounds";

const RETRY_MS = 60_000;
const COMPRESSED = /^audio\/(webm|ogg)/;

type Waiting = AudioLibraryItem & { blobId: string };

function waitingUpload(
  library: readonly AudioLibraryItem[],
  refused: ReadonlySet<string>,
): Waiting | undefined {
  return library.find(
    (item): item is Waiting =>
      item.blobId !== null && item.assetId === undefined && !refused.has(item.blobId),
  );
}

async function sendSound({ blobId, name, kind }: Waiting): Promise<string | null> {
  const stored = await loadAudio(blobId);
  if (!stored) {
    return null;
  }
  const small = COMPRESSED.test(stored.type) ? stored : await compressSound(stored, kind);
  const { id } = await uploadAsset(small, `som.${soundExtension(small.type)}`);
  await saveAccountSound({ assetId: id, name, kind });
  return id;
}

export function useSoundUploads(store: EditorStore, leading: boolean) {
  const queryClient = useQueryClient();
  const { document } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const refused = useRef(new Set<string>());
  const busy = useRef(false);
  const full = useRef(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [attempt, tryAgain] = useReducer((count: number) => count + 1, 0);

  const uploadNext = useEffectEvent(async () => {
    if (!leading || busy.current || full.current) {
      return;
    }
    const item = waitingUpload(store.getSnapshot().document.audioLibrary, refused.current);
    if (!item) {
      return;
    }
    busy.current = true;
    clearTimeout(retryTimer.current);
    try {
      const assetId = await sendSound(item);
      if (assetId) {
        store.navigate((current) => withStoredSound(current, item.blobId, { assetId }));
        void queryClient.invalidateQueries({ queryKey: accountSoundsKey });
      } else {
        refused.current.add(item.blobId);
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === "audio_quota_exceeded") {
        full.current = true;
        toast(
          "Sua conta ficou sem espaço para sons. Os que faltam tocam só neste computador. Tire sons em Áudio, Sons da conta.",
        );
      } else if (isPermanentUploadError(error)) {
        refused.current.add(item.blobId);
        toast(`${item.name} não foi para a sua conta e toca só neste computador.`);
      } else {
        retryTimer.current = setTimeout(tryAgain, RETRY_MS);
        return;
      }
    } finally {
      busy.current = false;
    }
    tryAgain();
  });

  useEffect(() => {
    void uploadNext();
  }, [document.audioLibrary, leading, attempt]);

  useEffect(() => {
    window.addEventListener("online", tryAgain);
    return () => {
      window.removeEventListener("online", tryAgain);
      clearTimeout(retryTimer.current);
    };
  }, []);
}
