import { useEffect, useSyncExternalStore } from "react";
import type { EditorStore } from "@/types/editor";
import type { PeerCloud, PeerSession } from "@/utils/live/peerSession";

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
  return useSyncExternalStore(peers.subscribe, peers.isLeading);
}
