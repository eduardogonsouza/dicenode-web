import { useSystemBook } from "@/hooks/catalog/useCatalogBook";
import type { FantasyKind } from "@/utils/catalog/fantasyKinds";
import { FANTASY_SYSTEM } from "@/utils/systems/systems";

export function useFantasyBook(kind: FantasyKind, enabled = true) {
  return useSystemBook(FANTASY_SYSTEM, kind, enabled);
}
