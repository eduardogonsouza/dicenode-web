import type { CharacterRecord } from "@/types/character";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { blockSystemOf, isOrdem, systemOf, type BlockSystem } from "@/utils/systems/systems";

type AgentSource = Pick<CharacterRecord, "system" | "data">;

interface AgentWords {
  label: string;
  badge: (source: AgentSource) => string;
  summary: (source: AgentSource) => string;
}

const systemName = ({ system }: AgentSource) => systemOf(system)?.name ?? "Sistema desconhecido";

const BY_SYSTEM_NAME: AgentWords = { label: "Sistema", badge: systemName, summary: systemName };

const WORDS: Record<BlockSystem, AgentWords> = {
  "fantasia-5e": {
    label: "Classe",
    badge: ({ data }) => `Nível ${normalizeFantasySheet(data).data.level}`,
    summary: ({ data }) => {
      const { klass, level } = normalizeFantasySheet(data).data;
      return `${klass || "Sem classe"} · nível ${level}`;
    },
  },
  "sobrevivencia-zumbi": BY_SYSTEM_NAME,
  livre: BY_SYSTEM_NAME,
};

const ORDEM_WORDS: AgentWords = {
  label: "Classe",
  badge: ({ data }) => `NEX ${normalizeCharacter(data).data.progression.nex}%`,
  summary: ({ data }) => {
    const { klass, progression } = normalizeCharacter(data).data;
    return `${klass?.label ?? "Sem classe"} · NEX ${progression.nex}%`;
  },
};

const wordsOf = (system: string) => (isOrdem(system) ? ORDEM_WORDS : WORDS[blockSystemOf(system)]);

export const agentBadge = (source: AgentSource): string => wordsOf(source.system).badge(source);

export const agentSummary = (source: AgentSource): string => wordsOf(source.system).summary(source);

export const agentSummaryLabel = (system: string): string => wordsOf(system).label;
