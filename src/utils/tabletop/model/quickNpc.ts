import { newAttack, writeAttacks } from "@/utils/archive/creatureData";
import { formatExpression, formatModifier, parseTypedDice } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { BAR_LIMIT, DICE_LIMIT, NAME_LIMIT } from "@/utils/systems/blockSheet";
import { lastDamageType, withoutDamageType } from "@/utils/systems/fantasy/defenses";
import { systemOf, type SystemSlug } from "@/utils/systems/systems";
import { startingCreature } from "./creatureToken";
import { MAX_TOKEN_HP } from "./limits";
import type { SheetRoll } from "@/types/blockSheet";

export interface QuickRoll {
  id: string;
  name: string;
  amount: number;
  flat: number;
  dice: string;
}

export interface QuickNpcDraft {
  hp: number;
  bar: string;
  defense: number | null;
  rolls: QuickRoll[];
}

type QuickField =
  | { key: "amount" | "flat"; label: string; min: number; max: number }
  | { key: "dice"; label: string; placeholder: string; problem: string };

interface QuickNpcRules {
  life: { label: string; initial: number; max: number; bar: string; asksName: boolean };
  defense: string | null;
  words: { title: string; name: string; another: string };
  initial: Pick<QuickRoll, "amount" | "flat">;
  fields: readonly QuickField[];
  misread: (roll: QuickRoll) => boolean;
  write: (draft: QuickNpcDraft) => Record<string, unknown>;
}

const DAMAGE_FIELD = {
  key: "dice",
  label: "Dano",
  placeholder: "2d6+3",
  problem: "Não entendi o dano. Escreva os dados assim: 2d6+3.",
} as const;
const BONUS_FIELD = { key: "amount", label: "Teste (bônus)", min: -99, max: 99 } as const;

const ATTACK_WORDS = {
  title: "Ataque",
  name: "Nome do ataque",
  another: "Criar outro ataque",
};

const unreadable = (dice: string) => dice.trim() !== "" && !parseTypedDice(dice).expression;

function rollNamed(name: string, detail: string, dice: string): Omit<SheetRoll, "id"> {
  const room = NAME_LIMIT - detail.length;
  return { name: `${name.slice(0, room).trim()}${detail}`, dice: dice.slice(0, DICE_LIMIT) };
}

const blockCreature = (
  system: SystemSlug,
  { hp, bar, rolls }: QuickNpcDraft,
  rollsOf: (roll: QuickRoll) => Omit<SheetRoll, "id">[],
) => ({
  ...startingCreature(system, hp, bar),
  rolls: rolls
    .flatMap((roll, index) =>
      rollsOf({
        ...roll,
        name: roll.name.trim() || `${QUICK_NPC[system].words.title} ${index + 1}`,
      }),
    )
    .map((roll) => ({ id: createId("roll"), ...roll })),
});

function fantasyRolls({ name, amount, dice }: QuickRoll): Omit<SheetRoll, "id">[] {
  const { expression } = parseTypedDice(withoutDamageType(dice));
  return [
    rollNamed(name, ": ataque", `1d20${formatModifier(amount)}`),
    ...(expression
      ? [rollNamed(name, `: ${lastDamageType(dice) || "dano"}`, formatExpression(expression, "-"))]
      : []),
  ];
}

const QUICK_NPC: Record<SystemSlug, QuickNpcRules> = {
  "ordem-paranormal": {
    life: { label: "PV", initial: 20, max: MAX_TOKEN_HP, bar: "", asksName: false },
    defense: "Defesa",
    words: ATTACK_WORDS,
    initial: { amount: 0, flat: 0 },
    fields: [BONUS_FIELD, DAMAGE_FIELD],
    misread: ({ dice }) => unreadable(dice),
    write: ({ hp, defense, rolls }) =>
      writeAttacks(
        { pv: hp, ...(defense === null ? {} : { defesa: defense }) },
        rolls.map(({ id, name, amount, dice }) => ({
          ...newAttack(),
          id,
          name,
          bonus: amount,
          damage: dice,
        })),
      ),
  },
  "fantasia-5e": {
    life: { label: "PV", initial: 20, max: BAR_LIMIT, bar: "Pontos de vida", asksName: false },
    defense: "Classe de Armadura",
    words: ATTACK_WORDS,
    initial: { amount: 0, flat: 0 },
    fields: [
      { ...BONUS_FIELD, label: "Bônus para acertar" },
      { ...DAMAGE_FIELD, placeholder: "1d6+2 cortante" },
    ],
    misread: ({ dice }) => dice.trim() !== "" && unreadable(withoutDamageType(dice) || "?"),
    write: (draft) => ({
      ...blockCreature("fantasia-5e", draft, fantasyRolls),
      ...(draft.defense !== null && {
        numbers: [{ id: "ca", name: "Classe de Armadura", value: draft.defense }],
      }),
    }),
  },
  "sobrevivencia-zumbi": {
    life: { label: "Vida", initial: 5, max: BAR_LIMIT, bar: "Vida", asksName: false },
    defense: null,
    words: ATTACK_WORDS,
    initial: { amount: 3, flat: 1 },
    fields: [
      { key: "amount", label: "Quantos dados", min: 1, max: 20 },
      { key: "flat", label: "Dano", min: 0, max: 99 },
    ],
    misread: () => false,
    write: (draft) =>
      blockCreature("sobrevivencia-zumbi", draft, ({ name, amount, flat }) => [
        { ...rollNamed(name, ` · dano ${flat}`, `${amount}d6`), mode: "count-sixes" },
      ]),
  },
  livre: {
    life: { label: "Quanto vale", initial: 20, max: BAR_LIMIT, bar: "Vida", asksName: true },
    defense: null,
    words: { title: "Rolagem", name: "Nome da rolagem", another: "Criar outra rolagem" },
    initial: { amount: 0, flat: 0 },
    fields: [
      {
        ...DAMAGE_FIELD,
        label: "Dados",
        placeholder: "2d6+1",
        problem: "Não entendi esses dados. Escreva como 2d6+1.",
      },
    ],
    misread: ({ name, dice }) => unreadable(dice) || (name.trim() !== "" && dice.trim() === ""),
    write: (draft) =>
      blockCreature("livre", draft, ({ name, dice }) => [rollNamed(name, "", dice)]),
  },
};

export const quickNpcOf = (system: string): QuickNpcRules =>
  QUICK_NPC[systemOf(system)?.slug ?? "livre"];

export const newQuickRoll = ({ initial }: QuickNpcRules): QuickRoll => ({
  id: createId("atk"),
  name: "",
  dice: "",
  ...initial,
});

const isWritten = ({ name, dice, amount, flat }: QuickRoll, { initial }: QuickNpcRules) =>
  Boolean(name || dice) || amount !== initial.amount || flat !== initial.flat;

export function writeQuickNpc(system: string, draft: QuickNpcDraft): Record<string, unknown> {
  const rules = quickNpcOf(system);
  return rules.write({ ...draft, rolls: draft.rolls.filter((roll) => isWritten(roll, rules)) });
}
