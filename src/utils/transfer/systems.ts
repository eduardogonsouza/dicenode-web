import type { RawItem, Reading } from "@/types/transfer";
import { createId } from "@/utils/id";
import { NAME_LIMIT, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import {
  DEFAULT_SYSTEM,
  fitsCampaign,
  isOrdem,
  systemNamed,
  systemOf,
} from "@/utils/systems/systems";
import { listOf, numberOf, recordOf, textOf } from "./fields";

export function systemOfItem(item: RawItem): { system: string } | { problem: string } {
  const given = textOf(item.sistema);
  if (!given || isOrdem(given)) return { system: DEFAULT_SYSTEM };
  const known = systemNamed(given);
  return known ? { system: known.slug } : { problem: `O sistema “${given}” não existe neste site` };
}

export const systemField = (system: string): RawItem =>
  isOrdem(system) ? {} : { sistema: system };

const entriesOf = (value: unknown): RawItem[] =>
  Array.isArray(value)
    ? listOf(value).map(recordOf)
    : Object.entries(recordOf(value)).map(([nome, valor]) => ({ nome, valor, dados: valor }));

const named = (entry: RawItem) => textOf(entry.nome).slice(0, NAME_LIMIT);

export function readBlocks(item: RawItem) {
  const bars = entriesOf(item.barras).map((entry) => ({
    id: createId("bar"),
    name: named(entry),
    max: numberOf(entry.maximo) ?? numberOf(entry.valor) ?? numberOf(entry.atual) ?? 0,
    current: numberOf(entry.atual),
  }));
  return normalizeBlockSheet({
    bars,
    numbers: entriesOf(item.numeros).map((entry) => ({
      id: createId("num"),
      name: named(entry),
      value: numberOf(entry.valor) ?? 0,
    })),
    rolls: entriesOf(item.rolagens).map((entry) => ({
      id: createId("roll"),
      name: named(entry),
      dice: textOf(entry.dados),
    })),
    notes: textOf(item.notas),
    vitals: Object.fromEntries(
      bars.flatMap(({ id, current }) => (current === null ? [] : [[id, current]])),
    ),
  }).data;
}

const nameOf = (slug: string) => systemOf(slug)?.name ?? slug;

export const wrongSystem = (system: string, campaignSystem: string) =>
  `É de ${nameOf(system)}, e esta campanha é de ${nameOf(campaignSystem)}`;

export function withFittingSystem<T extends { system?: string }>(
  reading: Reading<T>,
  campaignSystem: string | null,
): Reading<T> {
  const system = reading.draft?.system ?? DEFAULT_SYSTEM;
  if (!reading.draft || !campaignSystem || fitsCampaign(system, campaignSystem)) return reading;
  return {
    ...reading,
    draft: null,
    warnings: [],
    problem: wrongSystem(system, campaignSystem),
  };
}
