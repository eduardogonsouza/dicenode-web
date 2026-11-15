import { CAMPAIGN_SOURCE } from "@/features/ordem/catalog";
import type { OrdemCatalog } from "@/types/ordem";
import type { AbilityRow, NexRow } from "./homebrewLists";

export const RULE_GAINS = [
  "Vaga de poder",
  "Habilidade de trilha",
  "Aumento de atributo",
  "Grau de treinamento",
] as const;

export const TRAIL_NEX = [10, 40, 65, 99] as const;

const POWER_SLOT = "Vaga de poder";
const POWER_PREFIX = "Poder de ";

export interface BringableAbility {
  name: string;
  description: string;
  from: string;
  kind: "class" | "trail";
  homebrew: boolean;
}

export function storedGain(gain: string, className: string) {
  if (gain !== POWER_SLOT) return gain;
  return `${POWER_PREFIX}${className.trim().toLocaleLowerCase("pt-BR") || "classe"}`;
}

export function gainLabel(stored: string) {
  return stored.startsWith(POWER_PREFIX) ? POWER_SLOT : stored;
}

export function placeGain(rows: readonly NexRow[], nex: number, gain: string): NexRow[] {
  return rows.map((row) =>
    row.nex === nex && !row.gains.includes(gain) ? { ...row, gains: [...row.gains, gain] } : row,
  );
}

export function removeGain(rows: readonly NexRow[], nex: number, index: number): NexRow[] {
  return rows.map((row) =>
    row.nex === nex ? { ...row, gains: row.gains.filter((_, at) => at !== index) } : row,
  );
}

function soleName(abilities: readonly AbilityRow[], index: number) {
  const name = abilities[index]?.name ?? "";
  const shared = abilities.some((ability, at) => at !== index && ability.name === name);
  return name && !shared ? name : null;
}

export function renameAbility(
  abilities: readonly AbilityRow[],
  rows: readonly NexRow[],
  index: number,
  to: string,
) {
  const from = soleName(abilities, index);
  return {
    abilities: abilities.map((ability, at) => (at === index ? { ...ability, name: to } : ability)),
    rows: rows.map((row) => ({
      ...row,
      gains: row.gains.map((gain) => (from !== null && gain === from ? to : gain)),
    })),
  };
}

export function dropAbility(
  abilities: readonly AbilityRow[],
  rows: readonly NexRow[],
  index: number,
) {
  const name = soleName(abilities, index);
  return {
    abilities: abilities.filter((_, at) => at !== index),
    rows: rows.map((row) => ({ ...row, gains: row.gains.filter((gain) => gain !== name) })),
  };
}

export function placeTrailAbility(
  abilities: readonly AbilityRow[],
  name: string,
  nex: number,
): AbilityRow[] {
  const previous = abilities.find((ability) => ability.name === name)?.nex ?? 0;
  return abilities.map((ability) => {
    if (ability.name === name) return { ...ability, nex };
    return ability.nex === nex ? { ...ability, nex: previous } : ability;
  });
}

export function stepNex(list: readonly number[], nex: number, step: -1 | 1) {
  return list[list.indexOf(nex) + step] ?? null;
}

export function moveGain(
  rows: readonly NexRow[],
  fromNex: number,
  index: number,
  toNex: number,
): NexRow[] {
  const gain = rows.find((row) => row.nex === fromNex)?.gains[index];
  if (gain === undefined) return [...rows];
  return placeGain(removeGain(rows, fromNex, index), toNex, gain);
}

export function unplaced(abilities: readonly AbilityRow[], rows: readonly NexRow[]) {
  const placed = new Set(rows.flatMap((row) => row.gains));
  return abilities.filter((ability) => !placed.has(ability.name));
}

export function bringable(
  catalog: Pick<OrdemCatalog, "classes" | "trails">,
  ownName: string,
): BringableAbility[] {
  const from =
    (kind: BringableAbility["kind"]) =>
    (owner: {
      name: string;
      source: string;
      abilities: { name: string; description: string }[];
    }) =>
      owner.name === ownName
        ? []
        : owner.abilities.map((ability) => ({
            name: ability.name,
            description: ability.description,
            from: owner.name,
            kind,
            homebrew: owner.source === CAMPAIGN_SOURCE,
          }));
  return [...catalog.classes.flatMap(from("class")), ...catalog.trails.flatMap(from("trail"))];
}

export function freshName(abilities: readonly AbilityRow[]) {
  const taken = new Set(abilities.map((ability) => ability.name));
  let count = 1;
  while (taken.has(count === 1 ? "Nova habilidade" : `Nova habilidade ${count}`)) count += 1;
  return count === 1 ? "Nova habilidade" : `Nova habilidade ${count}`;
}
