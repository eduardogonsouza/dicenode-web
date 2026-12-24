import { useEffect, useEffectEvent, useRef } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import type { AccountLibrary } from "@/types/editor";
import { accountId } from "@/utils/cloud/accountLibrary";

export const ARRIVING_CREATURE = "criatura";

export function useArrivingCreature(
  account: AccountLibrary | undefined,
  place: (libraryId: string) => void,
) {
  const [params] = useSearchParams();
  const tokenId = params.get(ARRIVING_CREATURE);
  const placed = useRef<string | null>(null);
  const ready = account?.ready === true;
  const arrive = useEffectEvent((id: string) => {
    const entry = account?.entries.find((other) => other.id === accountId(id));
    if (!entry) {
      toast("Não achei essa criatura no bestiário.");
      return;
    }
    place(entry.id);
    toast(`${entry.name} está na cena, escondida dos jogadores.`);
  });

  useEffect(() => {
    if (!ready || !tokenId || placed.current === tokenId) return;
    placed.current = tokenId;
    arrive(tokenId);
  }, [ready, tokenId]);
}
