import type { FantasySheet } from "@/types/fantasy";
import type { RawItem } from "@/types/transfer";
import { sameText } from "@/utils/search";
import { DEFENSE_LISTS, readDamageTypes } from "@/utils/systems/fantasy/defenses";
import { FANTASY_SKILLS } from "@/utils/systems/fantasy/labels";
import {
  LIFE,
  lifeBar,
  newFantasySheet,
  normalizeFantasySheet,
  SKILL_KEYS,
} from "@/utils/systems/fantasy/schema";
import { listOf, numberOf, recordOf, textOf } from "./fields";

export function readFantasy(item: RawItem): FantasySheet {
  const base = newFantasySheet();
  const max = numberOf(item.vida) ?? 10;
  const skills = listOf(item.pericias).flatMap((given) =>
    SKILL_KEYS.filter((key) => sameText(FANTASY_SKILLS[key].label, textOf(given))).map(
      (key) => [key, 1] as const,
    ),
  );
  return normalizeFantasySheet({
    ...base,
    klass: textOf(item.classe),
    species: textOf(item.especie),
    background: textOf(item.antecedente),
    level: numberOf(item.nivel) ?? base.level,
    abilities: { ...base.abilities, ...numbersIn(recordOf(item.atributos)) },
    armorClass: numberOf(item.classeDeArmadura) ?? base.armorClass,
    speed: textOf(item.deslocamento) || base.speed,
    bars: [lifeBar(max)],
    vitals: { [LIFE]: max },
    skills: { ...base.skills, ...Object.fromEntries(skills) },
    defenses: Object.fromEntries(
      DEFENSE_LISTS.map(({ key, item: field }) => [key, readDamageTypes(typedList(item[field]))]),
    ),
    notes: textOf(item.notas),
  }).data;
}

const typedList = (given: unknown) =>
  (Array.isArray(given) ? given : [given]).map(textOf).join(",");

const numbersIn = (given: RawItem) =>
  Object.fromEntries(
    Object.entries(given).flatMap(([key, value]) => {
      const read = numberOf(value);
      return read === null ? [] : [[key, read]];
    }),
  );
