import { plainText } from "@/utils/richDoc";
import { z } from "zod";
import { formatExpression, parseDiceExpression } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { list, looseInteger, optionalText, text } from "@/utils/schema";
import type { CreatureAttack, ResourceMode } from "@/types/archive";

export const MAX_ATTACKS = 20;
export const MAX_ATTACK_DICE = 20;
export const MAX_ATTACK_NOTES = 600;

const storedAttack = z.object({
  id: optionalText,
  name: text("", 120),
  bonus: looseInteger(0, -99, 99),
  damage: text("", 120),
  notes: text("", MAX_ATTACK_NOTES),
  dice: looseInteger(1, 0, MAX_ATTACK_DICE),
  critical: looseInteger(20, 2, 20),
  multiplier: looseInteger(2, 2, 10),
  damageType: text("", 40),
  range: text("", 40),
  extraDamage: text("", 120),
});

const typedText = (max: number) =>
  z
    .string()
    .catch("")
    .transform((value) => value.slice(0, max));

const typedAttack = storedAttack.extend({
  name: typedText(120),
  damage: typedText(120),
  notes: typedText(MAX_ATTACK_NOTES),
  extraDamage: typedText(120),
});

export function attackTitle(name: string, index: number): string {
  return name.trim() || `Ataque ${index + 1}`;
}

export function readAttacks(data: Record<string, unknown>): CreatureAttack[] {
  return list(storedAttack, MAX_ATTACKS)
    .parse(data.attacks)
    .filter((attack) => attack.name || attack.damage || attack.bonus !== 0)
    .map((attack, index) => ({
      ...attack,
      id: attack.id ?? `atk-${index + 1}`,
      name: attackTitle(attack.name, index),
    }));
}

export function readTypedAttacks(data: Record<string, unknown>): CreatureAttack[] {
  return list(typedAttack, MAX_ATTACKS)
    .parse(data.attacks)
    .map((attack, index) => ({ ...attack, id: attack.id ?? `atk-${index + 1}` }));
}

export function writeAttacks(
  data: Record<string, unknown>,
  attacks: CreatureAttack[],
): Record<string, unknown> {
  return { ...data, attacks: attacks.slice(0, MAX_ATTACKS) };
}

export function newAttack(): CreatureAttack {
  return {
    id: createId("atk"),
    name: "",
    bonus: 0,
    damage: "",
    notes: "",
  };
}

const SENTENCE_SPLIT = /\n+|(?<=[.;])\s+(?=[A-ZÀ-Ú])/;
const BONUS = /([+-])\s*(\d{1,2})(?!\s*d)/i;
const TEST = /(\d{1,2})\s*d20(?:\s*([+-])\s*(\d{1,2})(?!\s*d))?/i;
const CRITICAL = /\b(\d{1,2})\s*\/\s*x\s*(\d)/i;

const signed = (sign: string | undefined, amount: string | undefined) =>
  Number(amount ?? 0) * (sign === "-" ? -1 : 1);

function parseTest(chunk: string) {
  const test = TEST.exec(chunk);
  const rest = test ? chunk.replace(test[0], " ") : chunk;
  if (test && (test[2] || parseDiceExpression(rest))) {
    return { dice: Number(test[1]), bonus: signed(test[2], test[3]), at: test.index, rest };
  }
  const bonus = BONUS.exec(chunk);
  return bonus && { dice: 1, bonus: signed(bonus[1], bonus[2]), at: bonus.index, rest: chunk };
}

function parseActionsText(text: string): CreatureAttack[] {
  if (!text.trim()) return [];

  return text
    .split(SENTENCE_SPLIT)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .slice(0, MAX_ATTACKS)
    .flatMap((chunk, index) => {
      const test = parseTest(chunk);
      const damage = parseDiceExpression(test?.rest ?? chunk);
      if (!damage && !test) return [];

      const critical = CRITICAL.exec(chunk);
      const cutAt = Math.min(
        test ? test.at : chunk.length,
        damage ? damageIndex(chunk) : chunk.length,
      );
      const name = chunk
        .slice(0, cutAt)
        .replace(/[\s.:,;–—-]*(?:\b(?:teste|dano))?[\s.:,;–—-]*$/i, "")
        .trim();

      return [
        {
          ...newAttack(),
          id: `parsed-${index}`,
          name: name || `Ação ${index + 1}`,
          dice: test?.dice ?? 1,
          bonus: test?.bonus ?? 0,
          damage: damage ? formatExpression(damage, "-") : "",
          ...(critical && { critical: Number(critical[1]), multiplier: Number(critical[2]) }),
        },
      ];
    });
}

function damageIndex(chunk: string): number {
  const match = /\d{0,2}\s*d\s*\d{1,3}/i.exec(chunk);
  if (!match) return chunk.length;
  const openParen = chunk.lastIndexOf("(", match.index);
  return openParen >= 0 ? openParen : match.index;
}

export function resolveAttacks(
  data: Record<string, unknown>,
  actionsText: string,
): { attacks: CreatureAttack[]; source: "structured" | "parsed" | "none" } {
  const structured = readAttacks(data);
  if (structured.length > 0) return { attacks: structured, source: "structured" };

  const parsed = parseActionsText(plainText(actionsText));
  if (parsed.length > 0) return { attacks: parsed, source: "parsed" };

  return { attacks: [], source: "none" };
}

export const RESOURCE_MODE_KEY = "recurso";

export function readResourceMode(data: Record<string, unknown>): ResourceMode {
  return data[RESOURCE_MODE_KEY] === "pd" ? "pd" : "pe-san";
}
