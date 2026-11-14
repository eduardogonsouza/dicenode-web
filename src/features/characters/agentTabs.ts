import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/characters";

export const AGENT_TAB_PARAM = "aba";
export const TABLES_TAB = "mesas";

const inScope = (record: CharacterRecord, scope: Campaign | null) =>
  !scope || record.campaignId === scope.id;

export function splitAgents(
  records: readonly CharacterRecord[],
  campaigns: readonly Campaign[],
  myId: string,
  scope: Campaign | null,
) {
  const shown = records.filter((record) => inScope(record, scope));
  const mine = shown.filter((record) => record.ownerId === myId);
  const tables = campaigns
    .filter((campaign) => campaign.role === "master" && (!scope || campaign.id === scope.id))
    .map((campaign) => ({
      campaign,
      records: shown.filter(
        (record) => record.ownerId !== myId && record.campaignId === campaign.id,
      ),
    }))
    .filter((table) => table.records.length > 0);
  return { mine, tables };
}

export function showsTablesTab(campaigns: readonly Campaign[], scope: Campaign | null) {
  return scope ? scope.role === "master" : campaigns.some(({ role }) => role === "master");
}
