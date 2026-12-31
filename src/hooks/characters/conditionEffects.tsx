import type { ReactNode } from "react";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { useCampaignSystem } from "@/hooks/campaigns/queries";
import { isOrdem } from "@/utils/systems/systems";
import type { ConditionDef } from "@/types/ordem";
import { ConditionsContext } from "./useConditionEffect";

const NO_CONDITIONS: readonly ConditionDef[] = [];

export function ConditionEffects({
  campaignId,
  children,
}: {
  campaignId: string | null;
  children: ReactNode;
}) {
  const ordem = isOrdem(useCampaignSystem(campaignId));
  const { catalog } = useOrdemCatalog(campaignId, ordem);
  return (
    <ConditionsContext value={ordem ? catalog.conditions : NO_CONDITIONS}>
      {children}
    </ConditionsContext>
  );
}
