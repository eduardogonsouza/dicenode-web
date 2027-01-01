import type { Received } from "@/types/sheetReceive";
import type { SurvivalSheet, SurvivalSkill, SurvivalTalent } from "@/types/survival";
import type { CatalogEntry } from "@/types/ordem";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import { readRows, writtenText } from "@/utils/campaigns/homebrew/brews/fields";
import { createId } from "@/utils/id";
import { clamp } from "@/utils/schema";
import { sameText } from "@/utils/search";
import { accepted, fullOf, NOT_FOR_SHEETS, receiveCondition, refused } from "../received";
import { BONUS_RANGE, DAMAGE_RANGE, MAX_GEAR, MAX_TALENTS, MAX_WEAPONS } from "./schema";
import { ARCHETYPES } from "./texts";

const numberIn = (text: string | undefined, { min, max }: { min: number; max: number }) =>
  clamp(Number(text) || 0, min, max);

function withTalents(
  sheet: SurvivalSheet,
  wanted: readonly Omit<SurvivalTalent, "id">[],
): SurvivalSheet {
  const added = wanted.filter(({ name }) =>
    sheet.talents.every((known) => !sameText(known.name, name)),
  );
  return {
    ...sheet,
    talents: [...sheet.talents, ...added.map((item) => ({ ...item, id: createId("talent") }))],
  };
}

function talentsReceived(before: SurvivalSheet, after: SurvivalSheet): Received<SurvivalSheet> {
  if (after.talents.length > MAX_TALENTS) return fullOf(`${MAX_TALENTS} talentos`);
  return after.talents.length === before.talents.length && after.archetype === before.archetype
    ? refused("Isso já está na ficha")
    : accepted(after);
}

export function receiveSurvival(
  sheet: SurvivalSheet,
  entry: CatalogEntry,
): Received<SurvivalSheet> {
  const brew = BREWS["sobrevivencia-zumbi"].brews.find(({ kind }) => kind === entry.kind);
  if (!brew) return refused(NOT_FOR_SHEETS);
  const { name } = entry;
  const values = brew.read(entry);
  const features = () =>
    readRows(values.features).map((row) => ({ name: row.name || name, text: row.text ?? "" }));

  switch (entry.kind) {
    case "weapon":
      if (sheet.weapons.length >= MAX_WEAPONS) return fullOf(`${MAX_WEAPONS} armas`);
      return accepted({
        ...sheet,
        weapons: [
          ...sheet.weapons,
          {
            id: createId("weapon"),
            name,
            skill: (values.skill || "briga") as SurvivalSkill,
            bonus: numberIn(values.bonus, BONUS_RANGE),
            damage: numberIn(values.damage, DAMAGE_RANGE),
            range: values.range ?? "",
            text: values[brew.textKey] ?? "",
          },
        ],
      });
    case "item":
    case "upgrade":
      if (sheet.gear.length >= MAX_GEAR) return fullOf(`${MAX_GEAR} equipamentos`);
      return accepted({
        ...sheet,
        gear: [
          ...sheet.gear,
          {
            id: createId("gear"),
            name,
            skill: (values.skill || null) as SurvivalSkill | null,
            bonus: numberIn(values.bonus, BONUS_RANGE),
            quantity: 1,
            text: entry.kind === "item" ? (values[brew.textKey] ?? "") : writtenText(brew, entry),
          },
        ],
      });
    case "feat":
      if (sheet.talents.length >= MAX_TALENTS) return fullOf(`${MAX_TALENTS} talentos`);
      return accepted({
        ...sheet,
        talents: [
          ...sheet.talents,
          { id: createId("talent"), name, text: writtenText(brew, entry) },
        ],
      });
    case "background":
      return talentsReceived(
        sheet,
        withTalents(sheet, [{ name: `Antecedente: ${name}`, text: writtenText(brew, entry) }]),
      );
    case "class": {
      const known = ARCHETYPES.find(({ label }) => sameText(label, name));
      const own = known ? [] : [{ name: `Arquétipo: ${name}`, text: values[brew.textKey] ?? "" }];
      return talentsReceived(
        sheet,
        withTalents({ ...sheet, archetype: known?.value ?? sheet.archetype }, [
          ...own,
          ...features(),
        ]),
      );
    }
    case "trail":
      return talentsReceived(
        sheet,
        withTalents(sheet, [
          { name: `Caminho: ${name}`, text: values[brew.textKey] ?? "" },
          ...features(),
        ]),
      );
    case "condition":
    case "injury":
      return receiveCondition(sheet, name);
    default:
      return refused(NOT_FOR_SHEETS);
  }
}
