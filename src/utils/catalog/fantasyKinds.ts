import {
  IconAlertTriangle,
  IconBackpack,
  IconFeather,
  IconMasksTheater,
  IconMedal,
  IconPaw,
  IconShield,
  IconSword,
  IconWand,
} from "@tabler/icons-react";
import type { z } from "zod";
import type { CatalogEntry } from "@/types/ordem";
import {
  bookBackgroundSchema,
  bookClassSchema,
  bookConditionSchema,
  bookFeatSchema,
  bookItemSchema,
  bookSpeciesSchema,
  bookSpellSchema,
  bookWeaponSchema,
  itemFacts,
  raritiesOf,
  spellParts,
  weaponFacts,
} from "@/utils/systems/fantasy/book";
import {
  bookMonsterSchema,
  CHALLENGES,
  comparedMonster,
  MONSTER_SIZES,
  monsterParts,
  sizeLine,
  typeLine,
} from "@/utils/systems/fantasy/monsters";
import { circleName } from "@/utils/systems/fantasy/labels";
import { CIRCLES } from "@/utils/systems/fantasy/schema";
import type { CatalogFact } from "./facts";
import type { CatalogFacet, KindSpec, ResultLine } from "./kinds";

export type FantasyKind =
  | "class"
  | "species"
  | "background"
  | "feat"
  | "weapon"
  | "item"
  | "spell"
  | "monster"
  | "condition";

type FantasySpec = KindSpec & { kind: FantasyKind };

const FEAT_CATEGORIES = ["Origem", "Geral", "Estilo de Luta", "Dádiva Épica"];

const capitalized = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

const RARITIES = ["Comum", "Incomum", "Raro", "Muito raro", "Lendário", "Artefato", "Varia"];

const line = (...parts: (string | null | undefined | false)[]): ResultLine => ({
  element: null,
  parts: parts.filter((part): part is string => Boolean(part)),
});

function reading<T, R>(schema: z.ZodType<T>, empty: R, read: (data: T) => R) {
  return (entry: CatalogEntry): R => {
    const parsed = schema.safeParse(entry.data);
    return parsed.success ? read(parsed.data) : empty;
  };
}

function facetOf<T>(
  schema: z.ZodType<T>,
  key: string,
  label: string,
  read: (data: T) => string | string[] | null,
  labelOf: (value: string) => string = (value) => value,
  order?: readonly string[],
): CatalogFacet {
  return { key, label, labelOf, order, valueOf: reading(schema, null, read) };
}

export const FANTASY_KINDS: readonly FantasySpec[] = [
  {
    kind: "class",
    path: "classes",
    label: "Classes",
    singular: "Classe",
    icon: IconShield,
    line: reading(bookClassSchema, line(), ({ hitDie, primary, spellAbility }) =>
      line(`d${hitDie}`, primary, spellAbility && "com magia"),
    ),
    texts: reading(bookClassSchema, [], ({ features, subclass }) => [
      ...(subclass ? [subclass.name] : []),
      ...[...features, ...(subclass?.features ?? [])].map(
        ({ name, originalName: english, text }) =>
          `${name}${english ? ` (${english})` : ""}. ${text}`,
      ),
    ]),
  },
  {
    kind: "species",
    path: "especies",
    label: "Espécies",
    singular: "Espécie",
    icon: IconMasksTheater,
    line: reading(bookSpeciesSchema, line(), ({ size, speed }) => line(size, speed)),
    texts: reading(bookSpeciesSchema, [], ({ traits }) =>
      traits.map(({ name, text }) => `${name}. ${text}`),
    ),
  },
  {
    kind: "background",
    path: "antecedentes",
    label: "Antecedentes",
    singular: "Antecedente",
    icon: IconFeather,
    line: reading(bookBackgroundSchema, line(), ({ feat }) => line(feat)),
    texts: reading(bookBackgroundSchema, [], ({ feat, tool, equipment }) => [
      feat,
      tool,
      equipment,
    ]),
  },
  {
    kind: "feat",
    path: "talentos",
    label: "Talentos",
    singular: "Talento",
    icon: IconMedal,
    order: reading(bookFeatSchema, 0, ({ category }) => FEAT_CATEGORIES.indexOf(category)),
    line: reading(bookFeatSchema, line(), ({ category, prerequisite }) =>
      line(category, prerequisite),
    ),
    texts: reading(bookFeatSchema, [], ({ text }) => [text]),
    facets: () => [
      facetOf(
        bookFeatSchema,
        "categoria",
        "Categoria",
        ({ category }) => category,
        undefined,
        FEAT_CATEGORIES,
      ),
    ],
  },
  {
    kind: "weapon",
    path: "armas",
    label: "Armas",
    singular: "Arma",
    icon: IconSword,
    line: reading(bookWeaponSchema, line(), ({ damage, damageType, category, mastery }) =>
      line([damage, damageType].filter(Boolean).join(" "), category, mastery),
    ),
    texts: reading(bookWeaponSchema, [], ({ properties, description }) => [
      properties,
      description,
    ]),
    facets: () => [
      facetOf(bookWeaponSchema, "categoria", "Categoria", ({ category }) => category || null),
      facetOf(
        bookWeaponSchema,
        "dano",
        "Tipo de dano",
        ({ damageType }) => damageType || null,
        capitalized,
      ),
      facetOf(bookWeaponSchema, "maestria", "Maestria", ({ mastery }) => mastery || null),
    ],
  },
  {
    kind: "item",
    path: "itens",
    label: "Itens",
    singular: "Item",
    icon: IconBackpack,
    line: reading(bookItemSchema, line(), ({ category, type, rarity, armorClass, price }) =>
      line(type || category, rarity, armorClass && `CA ${armorClass}`, price),
    ),
    texts: reading(bookItemSchema, [], ({ description }) => [description]),
    facets: () => [
      facetOf(bookItemSchema, "categoria", "Categoria", ({ category }) => category || null),
      facetOf(
        bookItemSchema,
        "raridade",
        "Raridade",
        ({ rarity }) => raritiesOf(rarity),
        undefined,
        RARITIES,
      ),
      facetOf(
        bookItemSchema,
        "sintonizacao",
        "Sintonização",
        ({ rarity, attunement }) => (rarity ? (attunement ? "sim" : "nao") : null),
        (value) => (value === "sim" ? "Precisa" : "Não precisa"),
        ["sim", "nao"],
      ),
    ],
  },
  {
    kind: "spell",
    path: "magias",
    label: "Magias",
    singular: "Magia",
    icon: IconWand,
    order: reading(bookSpellSchema, 0, ({ level }) => level),
    line: reading(bookSpellSchema, line(), (spell) => line(...spellParts(spell))),
    texts: reading(bookSpellSchema, [], ({ text, higher, classes }) => [
      text,
      higher,
      classes.join(", "),
    ]),
    facets: () => [
      facetOf(
        bookSpellSchema,
        "circulo",
        "Círculo",
        ({ level }) => String(level),
        (value) => circleName(Number(value)),
        Array.from({ length: CIRCLES + 1 }, (_, level) => String(level)),
      ),
      facetOf(bookSpellSchema, "classe", "Classe", ({ classes }) => classes),
      facetOf(bookSpellSchema, "escola", "Escola", ({ school }) => school),
      facetOf(
        bookSpellSchema,
        "concentracao",
        "Concentração",
        ({ concentration }) => (concentration ? "sim" : "nao"),
        (value) => (value === "sim" ? "Com concentração" : "Sem concentração"),
        ["sim", "nao"],
      ),
      facetOf(
        bookSpellSchema,
        "ritual",
        "Ritual",
        ({ ritual }) => (ritual ? "sim" : "nao"),
        (value) => (value === "sim" ? "Pode ser ritual" : "Não é ritual"),
        ["sim", "nao"],
      ),
    ],
  },
  {
    kind: "monster",
    path: "monstros",
    label: "Monstros",
    singular: "Monstro",
    icon: IconPaw,
    line: reading(bookMonsterSchema, line(), (monster) =>
      line(`Desafio ${monster.challenge}`, typeLine(monster), sizeLine(monster)),
    ),
    texts: reading(bookMonsterSchema, [], (monster) => [
      typeLine(monster),
      ...monsterParts(monster).flatMap(({ items }) =>
        items.map(({ name, text }) => `${name}. ${text}`),
      ),
    ]),
    facets: () => [
      facetOf(
        bookMonsterSchema,
        "desafio",
        "Nível de desafio",
        ({ challenge }) => challenge,
        undefined,
        CHALLENGES,
      ),
      facetOf(bookMonsterSchema, "tipo", "Tipo", ({ type }) => type),
      facetOf(
        bookMonsterSchema,
        "tamanho",
        "Tamanho",
        ({ sizes }) => sizes,
        undefined,
        MONSTER_SIZES,
      ),
    ],
  },
  {
    kind: "condition",
    path: "condicoes",
    label: "Condições",
    singular: "Condição",
    icon: IconAlertTriangle,
    line: reading(bookConditionSchema, line(), ({ duration }) => line(duration)),
    texts: reading(bookConditionSchema, [], ({ description }) => [description]),
  },
];

const OWN_FACTS: Partial<Record<string, (entry: CatalogEntry) => readonly CatalogFact[] | null>> = {
  weapon: reading(bookWeaponSchema, null, weaponFacts),
  item: reading(bookItemSchema, null, itemFacts),
  monster: reading(bookMonsterSchema, null, comparedMonster),
};

export const fantasyFacts = (entry: CatalogEntry) => OWN_FACTS[entry.kind]?.(entry) ?? null;

export function originalName(entry: CatalogEntry): string {
  const { originalName: name } = entry.data;
  return typeof name === "string" ? name : "";
}
