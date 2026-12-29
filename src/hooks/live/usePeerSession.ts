import { useEffect, useSyncExternalStore } from "react";
import type { EditorStore } from "@/types/editor";
import { toast } from "sonner";
import type { PeerCloud, PeerSession } from "@/utils/live/peerSession";

const PEER_FAILURE_TOAST = "peer-failure";

function usePeerFailureNotice(failing: boolean) {
  useEffect(() => {
    if (!failing) {
      return;
    }
    toast(
      "Esta tela não está recebendo as mudanças da sua outra tela. Recarregue a página para igualar.",
      {
        id: PEER_FAILURE_TOAST,
        duration: Infinity,
        action: { label: "Recarregar", onClick: () => window.location.reload() },
      },
    );
    return () => {
      toast.dismiss(PEER_FAILURE_TOAST);
    };
  }, [failing]);
}

export function usePeerSounding(peers: PeerSession) {
  return useSyncExternalStore(peers.subscribe, peers.isSounding);
}

export function usePeerSession(
  peers: PeerSession,
  store: EditorStore,
  scope: string,
  tabletopId: string | null,
  cloud?: PeerCloud,
) {
  useEffect(() => {
    peers.start(store, { scope, tabletopId }, cloud);
    return () => peers.stop();
  }, [peers, store, scope, tabletopId, cloud]);
  usePeerFailureNotice(useSyncExternalStore(peers.subscribe, peers.isFailing));
  return useSyncExternalStore(peers.subscribe, peers.isLeading);
}
