import { CIRCLE_COST } from "@/utils/catalog/details";
import { powerCost } from "@/utils/catalog/powerCost";
import { ignoredDiceNote, parseDiceExpression } from "@/utils/dice/dice";
import { nexStep } from "@/utils/ordem/rules";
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
}

export interface RitualVersion {
  label: string;
  cost: number;
  text: string;
  dice: string;
}

type DiceField = "dice" | "diceDiscente" | "diceTrue";

const BASE_DIFFICULTY = 10;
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
const NAMED_TIER = /\((\d+)\s*P[ED],\s*\+(\d+)\)/;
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

export function ritualDifficulty(data: CharacterData, catalog: OrdemCatalog): number {
  return BASE_DIFFICULTY + effortLimit(data, catalog) + data.attributes.pre;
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

export function powerUse(name: string, description: string, written = ""): ResourceUse | null {
  const text = plainText(description);
  const tier = NAMED_TIER.exec(name);
  const cost = tier && !written.trim() ? Number(tier[1]) : powerCost([text], written)?.amount;
  if (!cost) {
    return null;
  }
  const bonus = Number(tier?.[2] ?? TEST_BONUS.exec(text)?.[1] ?? 0);
  return {
    title: name,
    cost,
    bonus,
    roll: null,
    note: bonus > 0 ? `+${bonus} no próximo teste` : "",
  };
}
