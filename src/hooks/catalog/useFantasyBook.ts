import { skipToken, useQuery } from "@tanstack/react-query";
import { listSystemCatalog } from "@/api/characters";
import type { FantasyKind } from "@/utils/catalog/fantasyKinds";
import { FANTASY_SYSTEM } from "@/utils/systems/systems";

export function useFantasyBook(kind: FantasyKind, enabled = true) {
  return useQuery({
    queryKey: ["catalog", FANTASY_SYSTEM, kind],
    queryFn: enabled ? () => listSystemCatalog(FANTASY_SYSTEM, kind) : skipToken,
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: false,
  });
}
