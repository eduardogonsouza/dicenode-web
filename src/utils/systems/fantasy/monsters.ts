import { z } from "zod";
import type { BookEntry, BookMonster, MonsterAction, MonsterDamage } from "@/types/fantasyBook";
import { formatModifier, MAX_WRITTEN_DICE, parseDiceExpression } from "@/utils/dice/dice";
import { serializeDoc, uniqueTitles, type DocBlock } from "@/utils/richDoc";
import { NAME_LIMIT, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { FANTASY_SYSTEM } from "@/utils/systems/systems";
import type { CreatureTransfer } from "@/utils/transfer/bestiary";
import { defensesField, readDamageTypes } from "./defenses";
import { ABILITIES } from "./labels";
import { modifier } from "./rules";
import { ABILITY_KEYS } from "./schema";

const experiencePoints = new Intl.NumberFormat("pt-BR");

const text = z.string().default("");
const whole = z.number().int();
const byAbility = z.record(z.enum(ABILITY_KEYS), whole);
const words = z.array(z.string()).default([]);

const action = z.object({
  name: z.string().min(1),
  note: text,
  text,
  attack: z.object({ bonus: whole }).nullable().default(null),
  damage: z.array(z.object({ dice: z.string().min(1), type: text, when: text })).default([]),
});

const actions = z.array(action).default([]);

export const bookMonsterSchema = z.object({
  originalName: z.string().min(1),
  sizes: z.array(z.string()).min(1),
  type: z.string().min(1),
  tag: text,
  alignment: text,
  armorClass: whole,
  initiative: whole,
  hitPoints: z.object({ average: whole, dice: z.string().min(1) }),
  speed: text,
  abilities: byAbility,
  saves: byAbility,
  skills: z.array(z.object({ name: z.string(), bonus: whole })).default([]),
  vulnerabilities: words,
  resistances: words,
  immunities: words,
  conditionImmunities: words,
  gear: text,
  passivePerception: whole,
  senses: text,
  languages: text,
  challenge: z.string().min(1),
  experience: whole,
  lairExperience: whole.nullable().default(null),
  proficiency: whole,
  traits: actions,
  actions,
  bonusActions: actions,
  reactions: actions,
  legendaryActions: actions,
  legendaryUses: text,
});

export const CHALLENGES = [
  "0",
  "1/8",
  "1/4",
  "1/2",
  ...Array.from({ length: 30 }, (_, index) => String(index + 1)),
];

const CELLS: Record<string, number> = {
  Miúdo: 0.5,
  Pequeno: 1,
  Médio: 1,
  Grande: 2,
  Enorme: 3,
  Imenso: 4,
};

export const MONSTER_SIZES = Object.keys(CELLS);

const CELL = 50;
const CELL_METERS = 1.5;
const TOKEN_COLOR = "#e06a52";
const PARTS = [
  ["traits", "Características"],
  ["actions", "Ações"],
  ["bonusActions", "Ações bônus"],
  ["reactions", "Reações"],
  ["legendaryActions", "Ações lendárias"],
] as const;

export const monsterParts = (monster: BookMonster) =>
  PARTS.map(([key, label]) => ({ key, label, items: monster[key] })).filter(
    ({ items }) => items.length > 0,
  );

export const sizeLine = ({ sizes }: BookMonster) => sizes.join(" ou ");

export const typeLine = ({ type, tag }: BookMonster) => (tag ? `${type} (${tag})` : type);

export const actionTitle = ({ name, note }: MonsterAction) => (note ? `${name} (${note})` : name);

export const legendaryLine = ({ legendaryUses }: BookMonster) =>
  `Usos por rodada: ${legendaryUses}. Cada uma é usada logo depois do turno de outra criatura.`;

export const withUnits = (value: string) => value.replace(/(\d) (m|cm|km|kg)\b/g, "$1\u00a0$2");

export const hitPointsLine = ({ hitPoints }: BookMonster) =>
  `${hitPoints.average} (${hitPoints.dice})`;

export const abilityLine = (monster: BookMonster, key: (typeof ABILITY_KEYS)[number]) => ({
  label: ABILITIES[key],
  score: monster.abilities[key],
  modifier: formatModifier(modifier(monster.abilities[key])),
  save: formatModifier(monster.saves[key]),
});

export const experienceLine = ({ experience, lairExperience }: BookMonster) =>
  [
    experiencePoints.format(experience),
    lairExperience !== null && `${experiencePoints.format(lairExperience)} no covil`,
  ]
    .filter(Boolean)
    .join(", ou ");

export function monsterFacts(monster: BookMonster): [string, string][] {
  const facts: [string, string][] = [
    ["Tendência", monster.alignment],
    [
      "Perícias",
      monster.skills.map(({ name, bonus }) => `${name} ${formatModifier(bonus)}`).join(", "),
    ],
    ["Vulnerabilidades", monster.vulnerabilities.join(", ")],
    ["Resistências a dano", monster.resistances.join(", ")],
    ["Imunidades a dano", monster.immunities.join(", ")],
    ["Imunidades a condições", monster.conditionImmunities.join(", ")],
    ["Sentidos", monster.senses],
    ["Percepção passiva", String(monster.passivePerception)],
    ["Idiomas", monster.languages],
    ["Equipamento", monster.gear],
  ];
  return facts.filter(([, value]) => value);
}

export const monsterStats = (monster: BookMonster): [string, string][] => [
  ["Classe de Armadura", String(monster.armorClass)],
  ["Pontos de vida", hitPointsLine(monster)],
  ["Iniciativa", formatModifier(monster.initiative)],
  ["Deslocamento", withUnits(monster.speed)],
  ["Bônus de proficiência", `+${monster.proficiency}`],
  ["Experiência", experienceLine(monster)],
];

export const comparedMonster = (monster: BookMonster): [string, string][] => [
  ["Nível de desafio", monster.challenge],
  ...monsterStats(monster),
  ...ABILITY_KEYS.map((key): [string, string] => {
    const { label, score, modifier: bonus, save } = abilityLine(monster, key);
    return [label, `${score} (${bonus}), resistência ${save}`];
  }),
  ...monsterFacts(monster).map(([label, value]): [string, string] => [label, withUnits(value)]),
];

function squares(speed: string): number {
  const meters = /^(\d+(?:,\d+)?) m/.exec(speed)?.[1] ?? "0";
  return Math.round(Number(meters.replace(",", ".")) / CELL_METERS);
}

function rollName(name: string, detail: string): string {
  const full = `${name}: ${detail}`;
  return full.length <= NAME_LIMIT
    ? full
    : `${name.slice(0, NAME_LIMIT - detail.length - 3).trim()}…: ${detail}`;
}

const damageDetail = ({ type, when }: MonsterDamage) =>
  when && when !== "à parte" ? `${type}, ${when}` : type;

function rollable(dice: string): string {
  const [, count = "0", rest = ""] = /^(\d+)(d.*)$/.exec(dice) ?? [];
  const sides = /^d\d+/.exec(rest)?.[0] ?? "";
  let left = Number(count);
  const groups: string[] = [];
  while (left > MAX_WRITTEN_DICE) {
    groups.push(`${MAX_WRITTEN_DICE}${sides}`);
    left -= MAX_WRITTEN_DICE;
  }
  return groups.length > 0 ? [...groups, `${left}${rest}`].join("+") : dice;
}

function rollsOf(monster: BookMonster) {
  const rolls = monsterParts(monster).flatMap(({ items }) =>
    items.flatMap(({ name, attack, damage }) => [
      ...(attack
        ? [{ name: rollName(name, "ataque"), dice: `1d20${formatModifier(attack.bonus)}` }]
        : []),
      ...damage
        .map((hit) => ({ name: rollName(name, damageDetail(hit)), dice: rollable(hit.dice) }))
        .filter(({ dice }) => parseDiceExpression(dice)),
    ]),
  );
  const names = uniqueTitles(rolls.map(({ name }) => name));
  return rolls.map(({ name, dice }, index) => ({
    id: `rolagem-${index + 1}`,
    name: names[index] ?? name,
    dice,
  }));
}

const written = (value: string, bold = false) => ({
  type: "text",
  text: value,
  styles: bold ? { bold: true } : {},
});

const paragraph = (title: string, value: string): DocBlock => ({
  type: "paragraph",
  content: [written(`${title}. `, true), written(value)],
});

const heading = (title: string): DocBlock => ({
  type: "heading",
  props: { level: 3 },
  content: [written(title.toUpperCase(), true)],
});

function actionBlocks(item: MonsterAction): DocBlock[] {
  const [first = "", ...rest] = item.text.split("\n");
  return [
    paragraph(actionTitle(item), first),
    ...rest.map((line) => ({ type: "paragraph", content: [written(line)] })),
  ];
}

function notesOf(monster: BookMonster): string {
  const saves = ABILITY_KEYS.map(
    (key) => `${ABILITIES[key]} ${formatModifier(monster.saves[key])}`,
  );
  return serializeDoc([
    paragraph("Tipo", `${typeLine(monster)}, ${sizeLine(monster)}`),
    paragraph(
      "Nível de desafio",
      `${monster.challenge} (XP ${experienceLine(monster)}; bônus de proficiência +${monster.proficiency})`,
    ),
    paragraph("Pontos de vida", hitPointsLine(monster)),
    paragraph("Deslocamento", monster.speed),
    paragraph("Testes de resistência", saves.join(", ")),
    ...monsterFacts(monster).map(([label, value]) => paragraph(label, value)),
    ...monsterParts(monster).flatMap(({ key, label, items }) => [
      heading(label),
      ...(key === "legendaryActions"
        ? [{ type: "paragraph", content: [written(legendaryLine(monster))] }]
        : []),
      ...items.flatMap(actionBlocks),
    ]),
  ]);
}

export function monsterCreature({ name, data: monster }: BookEntry<BookMonster>): CreatureTransfer {
  const number = (id: string, label: string, value: number) => ({ id, name: label, value });
  const { data } = normalizeBlockSheet({
    bars: [{ id: "vida", name: "Pontos de vida", max: monster.hitPoints.average }],
    vitals: { vida: monster.hitPoints.average },
    numbers: [
      number("ca", "Classe de Armadura", monster.armorClass),
      number("iniciativa", "Iniciativa", monster.initiative),
      number("deslocamento", "Deslocamento (quadros)", squares(monster.speed)),
      ...ABILITY_KEYS.map((key) => number(key, ABILITIES[key], monster.abilities[key])),
    ],
    rolls: rollsOf(monster),
  });
  const cells = CELLS[monster.sizes[0] ?? ""] ?? 1;
  return {
    system: FANTASY_SYSTEM,
    name,
    data: {
      ...data,
      defenses: defensesField.parse({
        resistant: readDamageTypes(monster.resistances.join(",")),
        immune: readDamageTypes(monster.immunities.join(",")),
        vulnerable: readDamageTypes(monster.vulnerabilities.join(",")),
      }),
    },
    notes: notesOf(monster),
    look: { color: TOKEN_COLOR, defaultSize: cells * CELL },
  };
}
