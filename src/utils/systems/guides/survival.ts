import { z } from "zod";
import type { SurvivalAttribute, SurvivalSheet, SurvivalSkill } from "@/types/survival";
import type { CatalogEntry } from "@/types/ordem";
import { brewOf } from "@/utils/campaigns/homebrew/brews";
import { readWords } from "@/utils/campaigns/homebrew/homebrewLists";
import { sentence } from "@/utils/catalog/details";
import { plural } from "@/utils/format";
import { createId } from "@/utils/id";
import { freeText } from "@/utils/schema";
import { ENTRY_NAME_LIMIT } from "../blockSheet";
import { withPlainTexts } from "../receive";
import { receiveSurvival } from "../survival/receive";
import { attributeOf } from "../survival/rules";
import {
  ATTRIBUTE_KEYS,
  bondsField,
  MAX_GEAR,
  newSurvivalSheet,
  normalizeSurvivalSheet,
  scores,
  SKILL_KEYS,
  suppliesField,
} from "../survival/schema";
import { SURVIVAL_SYSTEM } from "../systems";
import { pickedEntry, splitList, type Guide, type GuideBook } from "./guide";

const AGES = ["young", "adult", "old"] as const;
export type SurvivalAge = (typeof AGES)[number];

export const POINTS: Record<SurvivalAge, { attributes: number; skills: number }> = {
  young: { attributes: 15, skills: 8 },
  adult: { attributes: 14, skills: 10 },
  old: { attributes: 13, skills: 12 },
};

export const ATTRIBUTE_START = 2;
const ATTRIBUTE_LIMIT = { key: 5, other: 4 };
const SKILL_LIMIT = { favorite: 3, other: 1 };

const pickedId = z.string().nullable().catch(null);

const survivalChoices = z.object({
  archetypeId: pickedId,
  backgroundId: pickedId,
  age: z.enum(AGES).catch("adult"),
  attributes: scores<SurvivalAttribute>(
    ATTRIBUTE_KEYS,
    ATTRIBUTE_START,
    ATTRIBUTE_START,
    ATTRIBUTE_LIMIT.key,
  ),
  skills: scores<SurvivalSkill>(SKILL_KEYS, 0, 0, SKILL_LIMIT.favorite),
  talentId: pickedId,
  bonds: bondsField,
  supplies: suppliesField,
  name: freeText(160),
  player: freeText(120),
});

export type SurvivalChoices = z.output<typeof survivalChoices>;

export const valuesOf = (entry: CatalogEntry | null) =>
  (entry && brewOf(SURVIVAL_SYSTEM, entry.kind)?.read(withPlainTexts(entry))) ?? {};

export const skillsOf = (entry: CatalogEntry | null): SurvivalSkill[] => {
  const { skill, skills } = valuesOf(entry);
  return [...(skill ? [skill] : []), ...(skills ? readWords(skills) : [])] as SurvivalSkill[];
};

const archetypeOf = (choices: SurvivalChoices, book: GuideBook) =>
  pickedEntry(book, "class", choices.archetypeId);

export const favoriteSkills = (choices: SurvivalChoices, book: GuideBook): SurvivalSkill[] => [
  ...skillsOf(archetypeOf(choices, book)),
  ...skillsOf(pickedEntry(book, "background", choices.backgroundId)),
];

export function keyAttribute(
  choices: SurvivalChoices,
  book: GuideBook,
): SurvivalAttribute | undefined {
  const [skill] = skillsOf(archetypeOf(choices, book));
  return skill && attributeOf(skill);
}

export const attributeLimit = (
  choices: SurvivalChoices,
  book: GuideBook,
  key: SurvivalAttribute,
): number => (keyAttribute(choices, book) === key ? ATTRIBUTE_LIMIT.key : ATTRIBUTE_LIMIT.other);

export const skillLimit = (
  choices: SurvivalChoices,
  book: GuideBook,
  key: SurvivalSkill,
): number =>
  favoriteSkills(choices, book).includes(key) ? SKILL_LIMIT.favorite : SKILL_LIMIT.other;

const sumOf = (values: Record<string, number>) =>
  Object.values(values).reduce((sum, value) => sum + value, 0);

export const pointsLeft = ({ age, attributes, skills }: SurvivalChoices) => ({
  attributes: POINTS[age].attributes - sumOf(attributes),
  skills: POINTS[age].skills - sumOf(skills),
});

function fit(choices: SurvivalChoices, book: GuideBook): SurvivalChoices {
  return {
    ...choices,
    attributes: Object.fromEntries(
      ATTRIBUTE_KEYS.map((key) => [
        key,
        Math.min(choices.attributes[key], attributeLimit(choices, book, key)),
      ]),
    ) as SurvivalChoices["attributes"],
    skills: Object.fromEntries(
      SKILL_KEYS.map((key) => [key, Math.min(choices.skills[key], skillLimit(choices, book, key))]),
    ) as SurvivalChoices["skills"],
  };
}

const points = (count: number) => plural(count, "ponto", "pontos");

function unspent(left: number, of: string, over: string): string | null {
  if (left === 0) return null;
  return left > 0 ? `Distribua ${points(left)} de ${of}` : `${points(-left)} a mais ${over}`;
}

function missing(choices: SurvivalChoices, book: GuideBook): (string | null)[] {
  const left = pointsLeft(choices);
  const background = pickedEntry(book, "background", choices.backgroundId);
  return [
    archetypeOf(choices, book)
      ? background
        ? null
        : "Escolha um antecedente"
      : "Escolha um arquétipo",
    unspent(left.attributes, "atributo", "nos atributos"),
    unspent(left.skills, "perícia", "nas perícias"),
    pickedEntry(book, "feat", choices.talentId) ? null : "Escolha um talento",
    choices.bonds.length > 0 ? null : "Crie um laço",
    choices.supplies.length > 0 ? null : "Crie um suprimento",
    choices.name.trim() ? null : "Dê um nome ao agente",
  ];
}

const gearNames = (text: string) =>
  splitList(text.includes(",") ? text.replace(/ e (?!.* e )/, ", ") : text);

function build(choices: SurvivalChoices, book: GuideBook): SurvivalSheet {
  const fitted = fit(choices, book);
  const background = pickedEntry(book, "background", fitted.backgroundId);
  const entries = [
    archetypeOf(fitted, book),
    background,
    pickedEntry(book, "feat", fitted.talentId),
  ];
  const sheet = entries.reduce<SurvivalSheet>(
    (current, entry) => {
      const received = entry && receiveSurvival(current, withPlainTexts(entry));
      return received?.ok ? received.data : current;
    },
    {
      ...newSurvivalSheet(),
      attributes: fitted.attributes,
      skills: fitted.skills,
      bonds: fitted.bonds,
      supplies: fitted.supplies,
    },
  );
  const { data } = normalizeSurvivalSheet({
    ...sheet,
    gear: gearNames(valuesOf(background).items ?? "")
      .slice(0, MAX_GEAR)
      .map((name) => ({
        id: createId("gear"),
        name: sentence(name).slice(0, ENTRY_NAME_LIMIT),
        skill: null,
        bonus: 0,
        quantity: 1,
        text: name.length > ENTRY_NAME_LIMIT ? name : "",
      })),
  });
  const life = data.bars.find(({ id }) => id === "vida")?.max ?? 0;
  return { ...data, vitals: { ...data.vitals, vida: life } };
}

function pointsLead(left: number, rule: string) {
  if (left === 0) return `Tudo distribuído. ${rule}`;
  return left > 0 ? `${points(left)} para usar. ${rule}` : `${points(-left)} a mais. ${rule}`;
}

export const survivalGuide: Guide<SurvivalChoices> = {
  steps: [
    {
      label: "Arquétipo",
      title: "Qual é o papel dela no grupo?",
      lead: "A idade dá os pontos. O arquétipo e o antecedente dizem em que ela é melhor.",
    },
    {
      label: "Atributos",
      title: "Distribua os atributos",
      lead: (choices) =>
        pointsLead(pointsLeft(choices).attributes, "Só o principal do arquétipo chega a 5."),
    },
    {
      label: "Perícias",
      title: "O que ela sabe fazer?",
      lead: (choices) =>
        pointsLead(pointsLeft(choices).skills, "As favoritas vão até 3, e as outras, até 1."),
    },
    {
      label: "Talento",
      title: "Qual é o truque dela?",
      lead: "Escolha um. Outros você ganha durante a campanha.",
    },
    {
      label: "Laços",
      title: "Quem segura ela em pé?",
      lead: "Buscar apoio de um laço tira 1 de Tensão.",
      canWait: true,
    },
    {
      label: "Suprimentos",
      title: "O que ainda tem na mochila?",
      lead: "O nível diz quanto sobra, de 0 a 6. Combine com o mestre.",
      canWait: true,
    },
    {
      label: "Quem é",
      title: "Quem é essa pessoa?",
      lead: (choices, book) =>
        `Vida ${build(choices, book).vitals.vida}. Os objetos do antecedente já estão na mochila. Só o nome é obrigatório.`,
    },
  ],
  picks: [
    { key: "archetypeId", kind: "class", lost: "o arquétipo" },
    { key: "backgroundId", kind: "background", lost: "o antecedente" },
    { key: "talentId", kind: "feat", lost: "o talento" },
  ],
  fit,
  choices: survivalChoices,
  blank: () => survivalChoices.parse({ supplies: newSurvivalSheet().supplies }),
  missing,
  build,
};
