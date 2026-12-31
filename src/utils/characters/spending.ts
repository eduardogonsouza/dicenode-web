import { CIRCLE_COST } from "@/utils/catalog/details";
import { powerCost } from "@/utils/catalog/powerCost";
import { ignoredDiceNote, parseDiceExpression } from "@/utils/dice/dice";
import { nexStep } from "@/utils/ordem/rules";
import { progression } from "@/utils/characters/progression";
import type { BoostTarget } from "@/utils/characters/weaponBoost";
import { plainText } from "@/utils/richDoc";
import type { CharacterData, RitualRef } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog } from "@/types/ordem";

export interface ResourceUse {
  title: string;
  cost: number;
  bonus: number;
  roll: RollRequest | null;
  note: string;
  target?: BoostTarget;
}

export interface RitualVersion {
  label: string;
  cost: number;
  text: string;
  dice: string;
}

type DiceField = "dice" | "diceDiscente" | "diceTrue";

const BASE_DIFFICULTY = 10;
const TURN_LIMIT = /limite de P[ED] por turno sobe em (\d+)/i;
const RITUAL_LIMIT = /soma presença ao limite de P[ED]/i;
const EVERY_RITUAL = /\+(\d+) na DT para resistir a todos os seus rituais/i;
const MAX_NAME = 60;
const VERSION_LINE = /^(Discente|Verdadeiro)\s*\(\s*\+?(\d+)\s*P[ED]\s*\)\s*:?\s*(.*)$/;
const VERSION_FIELDS: Record<string, DiceField> = {
  Discente: "diceDiscente",
  Verdadeiro: "diceTrue",
};
const DICE = String.raw`\d+d\d+(?:\s?\+\s?\d+)?`;
const DICE_THEN_EFFECT = new RegExp(
  String.raw`(?<![+\-−\d])(${DICE})(?! x)(?= (?:de dano|PV|pontos de vida))`,
);
const EFFECT_THEN_DICE = new RegExp(
  String.raw`(?:(?<!bônus de )dano|cura|PV temporários) (?:de|vira|para) (${DICE})(?! x)`,
);
const NAMED_TIER = /\((\d+)\s*P[ED](?:,\s*\+(\d+))?\)/;
const TEST_BONUS =
  /P[ED] para (?:receber )?\+(\d+)(?!d) (?:nesse|no|em um|em) (?:teste|testes|ataque)\b/;

export const effortKey = (data: CharacterData) => (data.resource === "pd" ? "pd" : "pe");

export const effortUnit = (data: CharacterData) => (data.resource === "pd" ? "PD" : "PE");

export const inEffortUnit = (data: CharacterData, text: string) =>
  data.resource === "pd" ? text.replace(/\b(?:PE|SAN)\b/g, "PD") : text;

export function effortLeft(data: CharacterData): number {
  const key = effortKey(data);
  return data.vitals[key] + data.tempVitals[key];
}

export function effortLimit(data: CharacterData, catalog: OrdemCatalog): number {
  const { nex } = data.progression;
  const row = catalog.nexLevels.find((level) => level.nex >= nex) ?? catalog.nexLevels.at(-1);
  return row?.effortLimit ?? nexStep(catalog.nexLevels, nex);
}

const bonusesFrom = (data: CharacterData, catalog: OrdemCatalog, pattern: RegExp) =>
  progression(data, catalog).gains.flatMap(({ name, detail }) => {
    const [, bonus] = pattern.exec(plainText(detail)) ?? [];
    return bonus ? [{ label: name, value: Number(bonus) }] : [];
  });

export function turnLimit(data: CharacterData, catalog: OrdemCatalog) {
  const bonuses = bonusesFrom(data, catalog, TURN_LIMIT);
  const base = effortLimit(data, catalog);
  return {
    total: bonuses.reduce((sum, { value }) => sum + value, base),
    text: [
      `${base}\u00a0do NEX\u00a0${data.progression.nex}%`,
      ...bonuses.map(({ label, value }) => `${value}\u00a0${label}`),
    ].join(" + "),
  };
}

export function ritualTurnLimit(data: CharacterData, catalog: OrdemCatalog): number {
  const { total } = turnLimit(data, catalog);
  const addsPresence = progression(data, catalog).gains.some(({ detail }) =>
    RITUAL_LIMIT.test(plainText(detail)),
  );
  return addsPresence ? total + data.attributes.pre : total;
}

export function ritualDifficulty(data: CharacterData, catalog: OrdemCatalog): number {
  const base = BASE_DIFFICULTY + effortLimit(data, catalog) + data.attributes.pre;
  return bonusesFrom(data, catalog, EVERY_RITUAL).reduce((sum, { value }) => sum + value, base);
}

export function diceInText(text: string): string {
  return DICE_THEN_EFFECT.exec(text)?.[1] ?? EFFECT_THEN_DICE.exec(text)?.[1] ?? "";
}

export function ritualVersions(ritual: RitualRef, catalog: OrdemCatalog): RitualVersion[] {
  const known = catalog.findRitual(ritual.id);
  const base = CIRCLE_COST[ritual.circle ?? known?.circle ?? 0];
  if (base === undefined) {
    return [];
  }
  const written = plainText(ritual.description ?? known?.description ?? "").split(/\r?\n/);
  const lines = [...written, ...(known?.upgrades ?? [])].map((line) => line.trim());
  const upgrades = new Map<string, RitualVersion>();
  for (const line of lines) {
    const [, label = "", extra, text = ""] = VERSION_LINE.exec(line) ?? [];
    const field = VERSION_FIELDS[label];
    if (field && !upgrades.has(label)) {
      upgrades.set(label, {
        label,
        cost: base + Number(extra),
        text,
        dice: ritual[field] || diceInText(text),
      });
    }
  }
  const normal = lines.filter((line) => !VERSION_LINE.test(line)).join(" ");
  return [
    { label: "Normal", cost: base, text: "", dice: ritual.dice || diceInText(normal) },
    ...upgrades.values(),
  ];
}

export function castRitual(
  name: string,
  resistance: string | undefined,
  version: RitualVersion,
  difficulty: number,
): ResourceUse {
  const title = version.label === "Normal" ? name : `${name} (${version.label})`;
  const dt = `DT ${difficulty}`;
  const expression = parseDiceExpression(version.dice);
  return {
    title,
    cost: version.cost,
    bonus: 0,
    note: resistance ? `${dt}, ${resistance}` : "",
    roll: expression && {
      ...expression,
      mode: "sum",
      label: `${name.slice(0, MAX_NAME)} · ${version.label}${resistance ? ` · ${dt}` : ""}${ignoredDiceNote(version.dice)}`,
    },
  };
}

export const plainUse = (title: string, cost: number): ResourceUse => ({
  title,
  cost,
  bonus: 0,
  roll: null,
  note: "",
});

export function powerUse(name: string, description: string, written = ""): ResourceUse | null {
  const text = plainText(description);
  const tier = NAMED_TIER.exec(name);
  const cost = tier && !written.trim() ? Number(tier[1]) : powerCost([text], written)?.amount;
  if (!cost) {
    return null;
  }
  const bonus = Number(tier?.[2] ?? TEST_BONUS.exec(text)?.[1] ?? 0);
  return {
    ...plainUse(name, cost),
    bonus,
    note: bonus > 0 ? `+${bonus} no próximo teste` : "",
  };
}
