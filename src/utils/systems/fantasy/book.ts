import { z } from "zod";
import type {
  BookBackground,
  BookChange,
  BookClass,
  BookEntry,
  BookFeat,
  BookItem,
  BookSpecies,
  BookSpell,
  BookUses,
  BookWeapon,
} from "@/types/fantasyBook";
import type { FantasyFeature, FantasySheet, FeatureUses } from "@/types/fantasy";
import type { CatalogEntry } from "@/types/ordem";
import { formatModifier } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { ABILITIES, circleName, FANTASY_SKILLS, HIT_DICE } from "./labels";
import { highestCircle, modifier, proficiency } from "./rules";
import { ABILITY_KEYS, CIRCLES, MAX_FEATURES, MAX_LEVEL, SKILL_KEYS } from "./schema";

const text = z.string().default("");
const count = z.number().int().nonnegative();
const original = z.string().default("");

const uses = z.object({
  reset: z.enum(["short", "long"]),
  column: z.string().optional(),
  ability: z.enum(ABILITY_KEYS).optional(),
  levels: z.array(z.tuple([count, count])).optional(),
});

const feature = z.object({
  level: count,
  name: z.string().min(1),
  originalName: original,
  text,
  uses: uses.optional(),
});

export const bookClassSchema = z.object({
  originalName: original,
  primary: text,
  hitDie: z.literal(HIT_DICE),
  saves: z.array(z.enum(ABILITY_KEYS)),
  skills: z.object({ choose: count, from: z.array(z.enum(SKILL_KEYS)) }),
  weapons: text,
  tools: text,
  armor: text,
  equipment: text,
  spellAbility: z.enum(ABILITY_KEYS).nullable(),
  pactSlots: z.boolean(),
  columns: z.array(z.string()),
  table: z.array(z.array(z.string())).length(MAX_LEVEL),
  slots: z.array(z.array(count).length(CIRCLES)).length(MAX_LEVEL),
  features: z.array(feature),
  subclass: z
    .object({
      name: z.string().min(1),
      originalName: original,
      features: z.array(feature),
    })
    .nullable()
    .default(null),
});

export const bookSpeciesSchema = z.object({
  originalName: original,
  creatureType: text,
  size: text,
  speed: text,
  traits: z.array(z.object({ name: z.string().min(1), text })),
});

export const bookBackgroundSchema = z.object({
  originalName: original,
  abilities: z.array(z.enum(ABILITY_KEYS)),
  feat: text,
  skills: z.array(z.enum(SKILL_KEYS)),
  tool: text,
  equipment: text,
  text,
});

export const bookFeatSchema = z.object({
  originalName: original,
  category: text,
  prerequisite: text,
  repeatable: z.boolean(),
  text,
});

export const bookSpellSchema = z.object({
  originalName: original,
  level: count.max(CIRCLES),
  school: text,
  classes: z.array(z.string()),
  time: text,
  range: text,
  components: text,
  duration: text,
  concentration: z.boolean(),
  ritual: z.boolean(),
  saves: z.array(z.enum(ABILITY_KEYS)),
  rolls: z.array(
    z.object({
      name: z.string().min(1),
      dice: z.string().min(1),
      higher: text,
      ability: z.boolean(),
    }),
  ),
  text,
  higher: text,
});

export const bookWeaponSchema = z.object({
  originalName: original,
  damage: text,
  damageType: text,
  category: text,
  range: text,
  properties: text,
  mastery: text,
  weight: text,
  price: text,
  description: text,
});

export const bookItemSchema = z.object({
  originalName: original,
  category: text,
  type: text,
  rarity: text,
  attunement: z.boolean().default(false),
  attunementBy: text,
  armorClass: text,
  strength: text,
  stealth: text,
  weight: text,
  price: text,
  description: text,
});

export const bookConditionSchema = z.object({
  originalName: original,
  duration: text,
  description: text,
});

type Fact = readonly [label: string, value: string];

export const weaponFacts = (weapon: BookWeapon): Fact[] => [
  ["Dano", [weapon.damage, weapon.damageType].filter(Boolean).join(" ")],
  ["Categoria", weapon.category],
  ["Alcance", weapon.range],
  ["Propriedades", weapon.properties],
  ["Maestria", weapon.mastery],
  ["Peso", weapon.weight],
  ["Preço", weapon.price],
];

export const itemFacts = (item: BookItem): Fact[] => [
  ["Categoria", item.category],
  ["Tipo", item.type],
  ["Raridade", item.rarity],
  ["Sintonização", item.attunement ? ["Sim", item.attunementBy].filter(Boolean).join(", ") : ""],
  ["Classe de Armadura", item.armorClass],
  ["Força", item.strength],
  ["Furtividade", item.stealth],
  ["Peso", item.weight],
  ["Preço", item.price],
];

export const raritiesOf = (rarity: string) =>
  rarity
    .replace(/ \([^)]*\)/g, "")
    .split(/, | ou /)
    .filter(Boolean);

export function readBook<T>(entries: readonly CatalogEntry[], schema: z.ZodType<T>) {
  return entries.flatMap((entry): BookEntry<T>[] => {
    const parsed = schema.safeParse(entry.data);
    return parsed.success
      ? [{ id: entry.id, slug: entry.slug, name: entry.name, data: parsed.data }]
      : [];
  });
}

export function classFeatures(klass: BookClass, level: number) {
  return [...klass.features, ...(klass.subclass?.features ?? [])]
    .filter((item) => item.level <= level)
    .toSorted((left, right) => left.level - right.level);
}

export function slotLine(slots: readonly number[]): string {
  return slots
    .flatMap((max, index) => (max > 0 ? [`${max} de ${circleName(index + 1)}`] : []))
    .join(", ");
}

export function levelLine(klass: BookClass, level: number): string {
  const slots = slotLine(klass.slots[level - 1] ?? []);
  return [
    `Proficiência ${formatModifier(proficiency(level))}`,
    ...klass.columns.flatMap((column, index) => {
      const value = klass.table[level - 1]?.[index] ?? "0";
      return value === "0" ? [] : [`${column}: ${value}`];
    }),
    ...(slots && !klass.pactSlots ? [`Espaços: ${slots}`] : []),
  ].join(" · ");
}

function usesAt(
  rule: BookUses | undefined,
  klass: BookClass,
  sheet: FantasySheet,
): FeatureUses | null {
  if (!rule) return null;
  const { reset, column, ability, levels } = rule;
  const inTable = klass.table[sheet.level - 1]?.[klass.columns.indexOf(column ?? "")];
  const max = ability
    ? Math.max(1, modifier(sheet.abilities[ability]))
    : levels
      ? (levels.findLast(([from]) => from <= sheet.level)?.[1] ?? 0)
      : Number.parseInt(inTable ?? "0", 10);
  return max > 0 ? { max, spent: 0, reset } : null;
}

export function withFeatures(
  sheet: FantasySheet,
  wanted: readonly Omit<FantasyFeature, "id">[],
): FantasySheet {
  const features = [...sheet.features];
  for (const item of wanted) {
    const at = features.findIndex(({ name }) => name === item.name);
    const kept = features[at];
    if (!kept) {
      features.push({ ...item, id: createId("feature") });
    } else if (item.uses && item.uses.max !== kept.uses?.max) {
      const spent = Math.min(item.uses.max, kept.uses?.spent ?? 0);
      features[at] = { ...kept, uses: { ...item.uses, spent } };
    }
  }
  return { ...sheet, features };
}

export function pickClass(sheet: FantasySheet, { name, data }: BookEntry<BookClass>): FantasySheet {
  const row = data.slots[sheet.level - 1] ?? [];
  return withFeatures(
    {
      ...sheet,
      klass: name,
      hitDice: { ...sheet.hitDice, size: data.hitDie },
      saves: { ...sheet.saves, ...eachAbility((key) => data.saves.includes(key)) },
      spellAbility: data.spellAbility,
      slotReset: data.pactSlots ? "short" : "long",
      slots: sheet.slots.map(({ spent }, index) => {
        const max = row[index] ?? 0;
        return { max, spent: Math.min(max, spent) };
      }),
    },
    classFeatures(data, sheet.level).map((item) => ({
      name: item.name,
      text: item.text,
      uses: usesAt(item.uses, data, sheet),
    })),
  );
}

const eachAbility = <V>(value: (key: (typeof ABILITY_KEYS)[number]) => V) =>
  Object.fromEntries(ABILITY_KEYS.map((key) => [key, value(key)])) as Record<
    (typeof ABILITY_KEYS)[number],
    V
  >;

export function pickSpecies(
  sheet: FantasySheet,
  { name, data }: BookEntry<BookSpecies>,
): FantasySheet {
  return withFeatures(
    { ...sheet, species: name, speed: data.speed || sheet.speed },
    data.traits.map((trait) => ({ ...trait, uses: null })),
  );
}

const written = (label: string, value: string) => (value ? `${label}. ${value}.` : "");

export const backgroundText = (data: BookBackground): string =>
  [
    [written("Atributos", data.abilities.map((key) => ABILITIES[key]).join(", ")), data.text]
      .filter(Boolean)
      .join(" "),
    written("Talento", data.feat),
    written("Ferramenta", data.tool),
    written("Equipamento", data.equipment),
  ]
    .filter(Boolean)
    .join("\n");

export function pickBackground(
  sheet: FantasySheet,
  { name, data }: BookEntry<BookBackground>,
): FantasySheet {
  const skills = { ...sheet.skills };
  for (const key of data.skills) if (skills[key] === 0) skills[key] = 1;
  return withFeatures({ ...sheet, background: name, skills }, [
    { name: `Antecedente: ${name}`, text: backgroundText(data), uses: null },
  ]);
}

export function pickFeat(sheet: FantasySheet, { name, data }: BookEntry<BookFeat>): FantasySheet {
  return withFeatures(sheet, [{ name, text: data.text, uses: null }]);
}

export const durationLine = ({ duration, concentration }: BookSpell): string =>
  concentration ? `Concentração, ${duration.toLowerCase()}` : duration;

export const spellParts = ({ level, school, concentration, ritual }: BookSpell): string[] => [
  circleName(level),
  school,
  ...(concentration ? ["concentração"] : []),
  ...(ritual ? ["ritual"] : []),
];

export const spellText = (data: BookSpell): string =>
  [
    ...[
      written("Tempo", data.time && `${data.time}${data.ritual ? " ou ritual" : ""}`),
      written("Alcance", data.range),
      written("Componentes", data.components),
      written("Duração", durationLine(data)),
      written("Resistência", data.saves.map((key) => ABILITIES[key]).join(", ")),
    ].filter(Boolean),
    "",
    data.text,
    ...(data.higher ? ["", `${higherTitle(data)}. ${data.higher}`] : []),
  ].join("\n");

export const higherTitle = ({ level }: Pick<BookSpell, "level">): string =>
  level === 0 ? "Em níveis maiores" : "Em círculo maior";

export function pickSpell(sheet: FantasySheet, { name, data }: BookEntry<BookSpell>): FantasySheet {
  return {
    ...sheet,
    spells: [
      ...sheet.spells,
      {
        id: createId("spell"),
        name,
        level: data.level,
        prepared: data.level > 0,
        text: spellText(data),
        rolls: data.rolls,
      },
    ],
  };
}

const plain = (value: string) => value.trim().toLocaleLowerCase("pt-BR");

export const hasSpell = (sheet: FantasySheet, name: string, level: number): boolean =>
  sheet.spells.some((spell) => spell.level === level && plain(spell.name) === plain(name));

export function spellScope(sheet: FantasySheet, spells: readonly BookEntry<BookSpell>[]) {
  const top = highestCircle(sheet);
  const klass = spells
    .flatMap(({ data }) => data.classes)
    .find((name) => plain(name) === plain(sheet.klass));
  const circles = top > 0 ? `até ${circleName(top)}` : "truques";
  return {
    label: klass ? `${klass}, ${circles}` : circles,
    fits: ({ level, classes }: BookSpell): boolean =>
      level <= top && (!klass || classes.includes(klass)),
  };
}

const FACTS = [
  ["klass", "Classe"],
  ["species", "Espécie"],
  ["background", "Antecedente"],
  ["speed", "Deslocamento"],
] as const;

const savesOf = (sheet: FantasySheet) =>
  ABILITY_KEYS.filter((key) => sheet.saves[key])
    .map((key) => ABILITIES[key])
    .join(" e ") || "nenhuma";

export const addedFeatures = (before: FantasySheet, after: FantasySheet) =>
  after.features.filter(({ id }) => before.features.every((feature) => feature.id !== id));

export function bookChanges(before: FantasySheet, after: FantasySheet): BookChange[] {
  const pairs: [string, string, string][] = [
    ...FACTS.map(([key, label]): [string, string, string] => [label, before[key], after[key]]),
    ["Dado de vida", `d${before.hitDice.size}`, `d${after.hitDice.size}`],
    ["Resistências", savesOf(before), savesOf(after)],
    [
      "Atributo de magia",
      before.spellAbility ? ABILITIES[before.spellAbility] : "nenhum",
      after.spellAbility ? ABILITIES[after.spellAbility] : "nenhum",
    ],
    [
      "Espaços de magia",
      slotLine(before.slots.map(({ max }) => max)) || "nenhum",
      slotLine(after.slots.map(({ max }) => max)) || "nenhum",
    ],
  ];
  const skills = SKILL_KEYS.filter((key) => before.skills[key] !== after.skills[key]);
  const added = addedFeatures(before, after);
  return [
    ...pairs.flatMap(([label, from, to]) =>
      from === to ? [] : [{ label, value: from ? `${from} → ${to}` : to }],
    ),
    ...(skills.length > 0
      ? [
          {
            label: "Perícias",
            value: skills.map((key) => FANTASY_SKILLS[key].label).join(" e "),
          },
        ]
      : []),
    ...(added.length > 0
      ? [
          {
            label: `Características novas (${added.length})`,
            value: added.map(({ name }) => name).join(", "),
          },
        ]
      : []),
  ];
}

export const fitsSheet = (after: FantasySheet): boolean => after.features.length <= MAX_FEATURES;

export function withoutPick(
  current: FantasySheet,
  before: FantasySheet,
  after: FantasySheet,
): FantasySheet {
  const added = new Set(addedFeatures(before, after).map(({ id }) => id));
  const usesBefore = new Map(before.features.map((feature) => [feature.id, feature.uses]));
  const usesAfter = new Map(after.features.map((feature) => [feature.id, feature.uses]));
  const back = <K extends keyof FantasySheet>(key: K) =>
    before[key] === after[key] ? {} : { [key]: before[key] };
  return {
    ...current,
    ...back("klass"),
    ...back("species"),
    ...back("background"),
    ...back("speed"),
    ...back("saves"),
    ...back("skills"),
    ...back("spellAbility"),
    ...back("slotReset"),
    ...back("slots"),
    hitDice: { ...current.hitDice, size: before.hitDice.size },
    features: current.features
      .filter(({ id }) => !added.has(id))
      .map((feature) =>
        usesBefore.get(feature.id) === usesAfter.get(feature.id)
          ? feature
          : { ...feature, uses: usesBefore.get(feature.id) ?? null },
      ),
  };
}
