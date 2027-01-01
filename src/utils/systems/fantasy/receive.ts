import type { z } from "zod";
import type { FantasyAttack, FantasySheet } from "@/types/fantasy";
import type { BookEntry, BookWeapon } from "@/types/fantasyBook";
import type { CatalogEntry } from "@/types/ordem";
import type { Received } from "@/types/sheetReceive";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import type { Brew } from "@/utils/campaigns/homebrew/brews/brew";
import { readRows, writtenText } from "@/utils/campaigns/homebrew/brews/fields";
import { formatExpression, parseDiceExpression } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { accepted, fullOf, NOT_FOR_SHEETS, receiveCondition, refused } from "../received";
import {
  bookBackgroundSchema,
  bookClassSchema,
  bookFeatSchema,
  bookSpeciesSchema,
  bookSpellSchema,
  bookWeaponSchema,
  fitsSheet,
  hasSpell,
  pickBackground,
  pickClass,
  pickFeat,
  pickSpecies,
  pickSpell,
  withFeatures,
} from "./book";
import { modifier, proficiency } from "./rules";
import { MAX_ATTACKS, MAX_FEATURES, MAX_ITEMS, MAX_SPELLS } from "./schema";

const UNREADABLE = "Falta informação para pôr isso numa ficha";
const FINESSE = "acuidade";
const MELEE = "corpo a corpo";

const brewFor = ({ kind }: CatalogEntry) =>
  BREWS["fantasia-5e"].brews.find((brew) => brew.kind === kind);

export function readFantasyEntry<T>(schema: z.ZodType<T>, entry: CatalogEntry) {
  const brew = brewFor(entry);
  return brew ? readAs(schema, brew, entry) : null;
}

function readAs<T>(schema: z.ZodType<T>, brew: Brew, entry: CatalogEntry): BookEntry<T> | null {
  const { id, slug, name } = entry;
  const whole = schema.safeParse(entry.data);
  const parsed = whole.success ? whole : schema.safeParse(brew.write(brew.read(entry)).data);
  return parsed.success ? { id, slug, name, data: parsed.data } : null;
}

function picked<T>(
  sheet: FantasySheet,
  entry: BookEntry<T> | null,
  pick: (sheet: FantasySheet, entry: BookEntry<T>) => FantasySheet,
): Received<FantasySheet> {
  if (!entry) return refused(UNREADABLE);
  const after = pick(sheet, entry);
  if (!fitsSheet(after)) return fullOf(`${MAX_FEATURES} características`);
  return JSON.stringify(after) === JSON.stringify(sheet)
    ? refused("Isso já está na ficha")
    : accepted(after);
}

function attackAbility({ abilities }: FantasySheet, { range, properties }: BookWeapon): number {
  const [strength, dexterity] = [modifier(abilities.for), modifier(abilities.des)];
  if (properties.toLowerCase().includes(FINESSE)) return Math.max(strength, dexterity);
  return range && !range.toLowerCase().includes(MELEE) ? dexterity : strength;
}

function attackDamage(
  { damage, damageType }: BookWeapon,
  ability: number,
): Pick<FantasyAttack, "damage" | "damageType"> {
  const dice = parseDiceExpression(damage);
  if (dice) {
    const modified = { ...dice, modifier: dice.modifier + ability };
    return { damage: formatExpression(modified, "-"), damageType };
  }
  const flat = Number.parseInt(damage, 10);
  const total = Number.isNaN(flat) ? "" : String(Math.max(0, flat + ability));
  return { damage: "", damageType: [total, damageType].filter(Boolean).join(" ") };
}

const withItem = (sheet: FantasySheet, brew: Brew, entry: CatalogEntry): FantasySheet => ({
  ...sheet,
  items: [
    ...sheet.items,
    { id: createId("item"), name: entry.name, quantity: 1, text: writtenText(brew, entry) },
  ],
});

function withWeapon(
  sheet: FantasySheet,
  brew: Brew,
  entry: CatalogEntry,
  weapon: BookWeapon,
): FantasySheet {
  const ability = attackAbility(sheet, weapon);
  const attack = {
    id: createId("attack"),
    name: entry.name,
    bonus: proficiency(sheet.level) + ability,
    ...attackDamage(weapon, ability),
  };
  return { ...withItem(sheet, brew, entry), attacks: [...sheet.attacks, attack] };
}

const withSubclass =
  (brew: Brew, entry: CatalogEntry) =>
  (sheet: FantasySheet): FantasySheet => {
    const values = brew.read(entry);
    return withFeatures(sheet, [
      { name: `Subclasse: ${entry.name}`, text: values[brew.textKey] ?? "", uses: null },
      ...readRows(values.features)
        .filter(({ level }) => Number(level) <= sheet.level)
        .map(({ name, text = "" }) => ({ name: name || entry.name, text, uses: null })),
    ]);
  };

export function receiveFantasy(sheet: FantasySheet, entry: CatalogEntry): Received<FantasySheet> {
  const brew = brewFor(entry);
  if (!brew) return refused(NOT_FOR_SHEETS);
  const read = <T>(schema: z.ZodType<T>) => readAs(schema, brew, entry);

  switch (entry.kind) {
    case "weapon": {
      const weapon = read(bookWeaponSchema);
      if (!weapon) return refused(UNREADABLE);
      if (sheet.attacks.length >= MAX_ATTACKS) return fullOf(`${MAX_ATTACKS} ataques`);
      if (sheet.items.length >= MAX_ITEMS) return fullOf(`${MAX_ITEMS} itens`);
      return accepted(withWeapon(sheet, brew, entry, weapon.data));
    }
    case "item":
    case "upgrade":
      return sheet.items.length >= MAX_ITEMS
        ? fullOf(`${MAX_ITEMS} itens`)
        : accepted(withItem(sheet, brew, entry));
    case "feat": {
      const feat = read(bookFeatSchema);
      if (!feat?.data.repeatable) return picked(sheet, feat, pickFeat);
      const alone = pickFeat({ ...sheet, features: [] }, feat).features;
      return picked(sheet, feat, () => ({ ...sheet, features: [...sheet.features, ...alone] }));
    }
    case "background":
      return picked(sheet, read(bookBackgroundSchema), pickBackground);
    case "class":
      return picked(sheet, read(bookClassSchema), pickClass);
    case "species":
      return picked(sheet, read(bookSpeciesSchema), pickSpecies);
    case "subclass":
      return picked(sheet, { ...entry, data: entry.data }, withSubclass(brew, entry));
    case "spell": {
      const spell = read(bookSpellSchema);
      if (!spell) return refused(UNREADABLE);
      if (hasSpell(sheet, spell.name, spell.data.level)) {
        return refused("Essa magia já está na ficha");
      }
      return sheet.spells.length >= MAX_SPELLS
        ? fullOf(`${MAX_SPELLS} magias`)
        : accepted(pickSpell(sheet, spell));
    }
    case "condition":
      return receiveCondition(sheet, entry.name);
    default:
      return refused(NOT_FOR_SHEETS);
  }
}
