import type { CharacterRecord } from "@/types/character";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { isOrdem, systemOf } from "@/utils/systems/systems";

type AgentSource = Pick<CharacterRecord, "system" | "data">;

const systemName = (system: string) => systemOf(system)?.name ?? "Sistema desconhecido";

export function agentBadge({ system, data }: AgentSource): string {
  if (!isOrdem(system)) return systemName(system);
  return `NEX ${normalizeCharacter(data).data.progression.nex}%`;
}

export function agentSummary({ system, data }: AgentSource): string {
  if (!isOrdem(system)) return systemName(system);
  const { klass, progression } = normalizeCharacter(data).data;
  return `${klass?.label ?? "Sem classe"} · NEX ${progression.nex}%`;
}
