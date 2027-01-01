import { z } from "zod";
import type { Creature } from "@/types/archive";
import type { FantasyDamage, FantasyDefenses } from "@/types/fantasy";
import { plainText } from "@/utils/richDoc";
import { asObject } from "@/utils/schema";
import { sameText } from "@/utils/search";
import { DAMAGE_TYPES } from "./labels";

const WRITTEN: Record<FantasyDamage, RegExp> = {
  ácido: /[aá]cid[oa]/gi,
  contundente: /contundente/gi,
  cortante: /cortante/gi,
  elétrico: /el[eé]tric[oa]|eletricidade/gi,
  energético: /energ[eé]tic[oa]|\benergia\b/gi,
  fogo: /\bfogo\b/gi,
  frio: /\bfrio\b/gi,
  necrótico: /necr[oó]tic[oa]/gi,
  perfurante: /perfurante/gi,
  psíquico: /ps[ií]quic[oa]/gi,
  radiante: /radiante/gi,
  trovejante: /trovejante/gi,
  venenoso: /venenos[oa]|\bveneno\b/gi,
};

const OTHER_NAMES: Record<string, FantasyDamage> = { veneno: "venenoso", energia: "energético" };

export const DEFENSE_LISTS = [
  { key: "resistant", label: "Resistências", fact: "Resistências a dano", item: "resistencias" },
  { key: "immune", label: "Imunidades", fact: "Imunidades a dano", item: "imunidades" },
  {
    key: "vulnerable",
    label: "Vulnerabilidades",
    fact: "Vulnerabilidades",
    item: "vulnerabilidades",
  },
] as const;

const typeNamed = (name: string) =>
  DAMAGE_TYPES.find((type) => sameText(type, name)) ??
  Object.entries(OTHER_NAMES).find(([other]) => sameText(other, name))?.[1];

const known = (names: readonly unknown[]): FantasyDamage[] => {
  const found = new Set(names.map((name) => (typeof name === "string" ? typeNamed(name) : null)));
  return DAMAGE_TYPES.filter((type) => found.has(type));
};

const damageList = z.array(z.unknown()).catch([]).transform(known);

const defenseLists = z.object({
  resistant: damageList,
  immune: damageList,
  vulnerable: damageList,
});

export const defensesField = z
  .unknown()
  .optional()
  .transform((raw): FantasyDefenses => defenseLists.parse(asObject(raw)));

export const readDamageTypes = (text: string): FantasyDamage[] =>
  known(text.split(/[,;.\n]|\se\s/).map((name) => name.trim()));

export const hasDefenses = (defenses: FantasyDefenses): boolean =>
  DEFENSE_LISTS.some(({ key }) => defenses[key].length > 0);

function notedDefenses(notes: string): FantasyDefenses {
  const lines = plainText(notes).split("\n");
  const noted = (fact: string) =>
    lines
      .filter((line) => line.startsWith(`${fact}.`))
      .flatMap((line) => readDamageTypes(line.slice(fact.length + 1)));
  const [resistant, immune, vulnerable] = DEFENSE_LISTS.map(({ fact }) => noted(fact));
  return defensesField.parse({ resistant, immune, vulnerable });
}

export const creatureDefenses = ({
  data,
  notes,
}: Pick<Creature, "data" | "notes">): FantasyDefenses =>
  data.defenses ? defensesField.parse(data.defenses) : notedDefenses(notes ?? "");

export function lastDamageType(text: string): FantasyDamage | "" {
  const mentions = DAMAGE_TYPES.flatMap((type) =>
    [...text.matchAll(WRITTEN[type])].map(({ index }) => ({ type, index })),
  );
  return mentions.sort((a, b) => b.index - a.index)[0]?.type ?? "";
}

export const withoutDamageType = (text: string): string =>
  DAMAGE_TYPES.reduce((rest, type) => rest.replace(WRITTEN[type], ""), text)
    .replace(/\bde\s*$/i, "")
    .trim();
