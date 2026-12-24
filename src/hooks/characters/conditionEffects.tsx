import type { ReactNode } from "react";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { ConditionsContext } from "./useConditionEffect";

export function ConditionEffects({
  campaignId,
  children,
}: {
  campaignId: string | null;
  children: ReactNode;
}) {
  const { catalog } = useOrdemCatalog(campaignId);
  return <ConditionsContext value={catalog.conditions}>{children}</ConditionsContext>;
}
