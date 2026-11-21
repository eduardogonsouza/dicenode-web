import { normalizeCharacter } from "@/utils/characters/normalize";
import type { CampaignMember } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";

export interface MemberAgent {
  name: string;
  nex: number;
}

export function agentsByOwner(records: readonly CharacterRecord[]) {
  const agents = new Map<string, MemberAgent>();
  for (const record of records) {
    if (!agents.has(record.ownerId)) {
      agents.set(record.ownerId, {
        name: record.name,
        nex: normalizeCharacter(record.data).data.progression.nex,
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
