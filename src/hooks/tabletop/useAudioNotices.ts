import { useEffect } from "react";
import { toast } from "sonner";
import { onAudioFailure, useAudioBlocked } from "@/utils/tabletop/editor/audio";

const BLOCKED_TOAST = "audio-blocked";

export function useAudioBlockedNotice(blocked: boolean) {
  useEffect(() => {
    if (!blocked) {
      return;
    }
    toast("O navegador segurou o som. Toque em qualquer lugar para liberar.", {
      id: BLOCKED_TOAST,
      duration: Infinity,
    });
    return () => {
      toast.dismiss(BLOCKED_TOAST);
    };
  }, [blocked]);
}

export function useAudioNotices() {
  useAudioBlockedNotice(useAudioBlocked());
  useEffect(
    () =>
      onAudioFailure((name) =>
        toast(`${name} não tocou. Confira o link ou envie o arquivo de novo.`, {
          id: `audio-failed-${name}`,
        }),
      ),
    [],
  );
}
