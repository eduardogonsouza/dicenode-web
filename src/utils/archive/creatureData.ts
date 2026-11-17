import { plainText } from "@/utils/richDoc";
import { z } from "zod";
import { formatExpression, parseDiceExpression } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import { list, looseInteger, optionalText, text } from "@/utils/schema";
import type { CreatureAttack, ResourceMode } from "@/types/archive";

export const MAX_ATTACKS = 20;

const storedAttack = z.object({
  id: optionalText,
  name: text("", 120),
  bonus: looseInteger(0, -99, 99),
  damage: text("", 120),
  notes: text("", 120),
});

export function readAttacks(data: Record<string, unknown>): CreatureAttack[] {
  return list(storedAttack, MAX_ATTACKS)
    .parse(data.attacks)
    .filter((attack) => attack.name || attack.damage || attack.bonus !== 0)
    .map((attack, index) => ({
      ...attack,
      id: attack.id ?? `atk-${index + 1}`,
      name: attack.name || `Ataque ${index + 1}`,
    }));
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

function parseActionsText(text: string): CreatureAttack[] {
  if (!text.trim()) return [];

  return text
    .split(SENTENCE_SPLIT)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .slice(0, MAX_ATTACKS)
    .flatMap((chunk, index) => {
      const damage = parseDiceExpression(chunk);
      const bonusMatch = BONUS.exec(chunk);
      if (!damage && !bonusMatch) return [];

      const cutAt = Math.min(
        bonusMatch ? chunk.indexOf(bonusMatch[0]) : chunk.length,
        damage ? damageIndex(chunk) : chunk.length,
      );
      const name = chunk
        .slice(0, cutAt)
        .replace(/[.:,;–—-]+\s*$/, "")
        .trim();

      return [
        {
          id: `parsed-${index}`,
          name: name || `Ação ${index + 1}`,
          bonus: bonusMatch ? Number(bonusMatch[2]) * (bonusMatch[1] === "-" ? -1 : 1) : 0,
          damage: damage ? formatExpression(damage, "-") : "",
          notes: chunk,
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
