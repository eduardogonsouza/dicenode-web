import { normalizeCharacter } from "@/utils/characters/normalize";
import type { AgentOrder, BrowseFacet, BrowseOrderOption } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";

const NO_CAMPAIGN = "sem-campanha";
const ME = "voce";
export const CLASS_FACET = "classe";

export const AGENT_ORDERS: readonly BrowseOrderOption<AgentOrder>[] = [
  { value: "editado", label: "Editado" },
  { value: "nome", label: "Nome" },
  { value: "nex", label: "NEX" },
];

const sheetOf = (record: CharacterRecord) => normalizeCharacter(record.data).data;

export function agentFacets(
  campaigns: readonly Campaign[],
  myId: string,
): BrowseFacet<CharacterRecord>[] {
  const names = new Map(campaigns.map((campaign) => [campaign.id, campaign.name]));
  return [
    {
      key: "campanhas",
      label: "Campanha",
      valueOf: (record) => record.campaignId ?? NO_CAMPAIGN,
      labelOf: (value) => (value === NO_CAMPAIGN ? "Sem campanha" : (names.get(value) ?? value)),
      order: [...campaigns.map((campaign) => campaign.id), NO_CAMPAIGN],
    },
    {
      key: CLASS_FACET,
      label: "Classe",
      valueOf: (record) => sheetOf(record).klass?.label ?? null,
      labelOf: (value) => value,
    },
    {
      key: "jogador",
      label: "Jogador",
      valueOf: (record) => (record.ownerId === myId ? ME : record.playerName || null),
      labelOf: (value) => (value === ME ? "Você" : value),
      order: [ME],
    },
  ];
}

const compareBy: Record<AgentOrder, (left: CharacterRecord, right: CharacterRecord) => number> = {
  editado: (left, right) => right.updatedAt.localeCompare(left.updatedAt),
  nome: (left, right) => left.name.localeCompare(right.name, "pt-BR"),
  nex: (left, right) => sheetOf(right).progression.nex - sheetOf(left).progression.nex,
};

export const AGENT_SEARCH_KEYS = [
  "name",
  (record: CharacterRecord) => record.playerName ?? "",
  (record: CharacterRecord) => sheetOf(record).trail?.label ?? "",
];

export function groupByCampaign(
  records: readonly CharacterRecord[],
  campaigns: readonly Campaign[],
) {
  const known = new Set(campaigns.map(({ id }) => id));
  return [
    ...campaigns.map(({ id, name }) => ({
      id,
      name,
      records: records.filter((record) => record.campaignId === id),
    })),
    {
      id: NO_CAMPAIGN,
      name: "Sem campanha",
      records: records.filter(({ campaignId }) => !campaignId || !known.has(campaignId)),
    },
  ].filter((group) => group.records.length > 0);
}

export function sortAgents(records: readonly CharacterRecord[], order: AgentOrder) {
  return records.toSorted(compareBy[order]);
}
