import { createTabletop } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import type { Campaign } from "@/types/campaigns";

const MESSAGES = { conflict: "Esta campanha já tem uma mesa ativa." };

export function useCreateTable(campaign: Campaign) {
  const create = useAction(() => createTabletop(campaign.id, campaign.name), [queryKeys.campaigns]);
  return { create, error: create.isError ? describeError(create.error, MESSAGES) : null };
}
