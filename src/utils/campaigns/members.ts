import { normalizeCharacter } from "@/utils/characters/normalize";
import { agentBadge, agentSummary } from "@/utils/characters/agentSummary";
import { barValues, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { isOrdem } from "@/utils/systems/systems";
import type { BarValue } from "@/types/blockSheet";
import type { CampaignMember } from "@/types/campaigns";
import type { CharacterData, CharacterRecord } from "@/types/character";

export interface MemberAgent {
  id: string;
  name: string;
  nex: number;
  imageAssetId: string | null;
  data: CharacterData;
  summary: string;
  badge: string;
  bars: BarValue[] | null;
}

export function agentsByOwner(records: readonly CharacterRecord[]) {
  const agents = new Map<string, MemberAgent>();
  for (const record of records) {
    if (!agents.has(record.ownerId)) {
      const { data } = normalizeCharacter(record.data);
      agents.set(record.ownerId, {
        id: record.id,
        name: record.name,
        nex: data.progression.nex,
        imageAssetId: record.imageAssetId,
        data,
        summary: agentSummary(record),
        badge: agentBadge(record),
        bars: isOrdem(record.system) ? null : barValues(normalizeBlockSheet(record.data).data),
      });
    }
  }
  return agents;
}

export function agentReadiness(
  members: readonly CampaignMember[],
  agents: ReadonlyMap<string, MemberAgent>,
) {
  const players = members.filter(({ role }) => role === "player");
  return {
    ready: players.filter(({ userId }) => agents.has(userId)).length,
    total: players.length,
  };
}
