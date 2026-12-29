import { useEffect } from "react";
import { toast } from "sonner";

const BLOCKED_TOAST = "sound-blocked";

export function useSoundBlockedNotice(blocked: boolean) {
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
