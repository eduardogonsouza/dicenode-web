import type { CharacterRecord } from "@/types/character";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { FANTASY_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";

type AgentSource = Pick<CharacterRecord, "system" | "data">;

const systemName = (system: string) => systemOf(system)?.name ?? "Sistema desconhecido";

export function agentBadge({ system, data }: AgentSource): string {
  if (system === FANTASY_SYSTEM) return `Nível ${normalizeFantasySheet(data).data.level}`;
  if (!isOrdem(system)) return systemName(system);
  return `NEX ${normalizeCharacter(data).data.progression.nex}%`;
}

export function agentSummary({ system, data }: AgentSource): string {
  if (system === FANTASY_SYSTEM) {
    const { klass, level } = normalizeFantasySheet(data).data;
    return `${klass || "Sem classe"} · nível ${level}`;
  }
  if (!isOrdem(system)) return systemName(system);
  const { klass, progression } = normalizeCharacter(data).data;
  return `${klass?.label ?? "Sem classe"} · NEX ${progression.nex}%`;
}
