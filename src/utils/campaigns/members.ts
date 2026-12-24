import { normalizeCharacter } from "@/utils/characters/normalize";
import type { CampaignMember } from "@/types/campaigns";
import type { CharacterData, CharacterRecord } from "@/types/character";

export interface MemberAgent {
  id: string;
  name: string;
  nex: number;
  imageAssetId: string | null;
  data: CharacterData;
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
