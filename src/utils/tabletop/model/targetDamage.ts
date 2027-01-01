import { RESISTANCE_TYPES, resistances } from "@/utils/characters/defenses";
import { readText } from "@/utils/archive/entries";
import { plainText } from "@/utils/richDoc";
import type { Creature } from "@/types/archive";
import type { CharacterData } from "@/types/character";

export type DamageType = (typeof RESISTANCE_TYPES)[number];

export type DamagePortion = "inteiro" | "metade" | "dobro" | "metadeDobro" | "nada";

export interface DamageDefenses {
  values: { type: string; value: number }[];
  immune: string[];
  resistant?: string[];
  vulnerable: string[];
}

export const NO_DEFENSES: DamageDefenses = { values: [], immune: [], vulnerable: [] };

const GENERAL = "Dano";
const PARANORMAL = "Paranormal";
const ELEMENTS: readonly string[] = ["Conhecimento", "Energia", "Morte", "Sangue"];
const half = (amount: number) => Math.floor(amount / 2);

const SUFFERED: Record<DamagePortion, (amount: number) => number> = {
  inteiro: (amount) => amount,
  metade: half,
  dobro: (amount) => amount * 2,
  metadeDobro: (amount) => half(amount) * 2,
  nada: () => 0,
};

const WRITTEN: readonly [DamageType, RegExp][] = [
  ["Balístico", /bal[ií]stic/i],
  ["Corte", /cort(?:e|ante)/i],
  ["Impacto", /impacto/i],
  ["Perfuração", /perfura/i],
  ["Fogo", /fogo/i],
  ["Frio", /\bfrio/i],
  ["Eletricidade", /el[eé]tric/i],
  ["Químico", /qu[ií]mic/i],
  ["Mental", /menta(?:l|is)/i],
  ["Conhecimento", /conhecimento/i],
  ["Energia", /energia/i],
  ["Morte", /\bmorte/i],
  ["Sangue", /sangue/i],
  ["Medo", /\bmedo/i],
  ["Paranormal", /paranorma(?:l|is)/i],
];

function typesIn(text: string): DamageType[] {
  const named = WRITTEN.filter(([, pattern]) => pattern.test(text)).map(([type]) => type);
  return named.length === 0 && /\bdano\b/i.test(text) ? [GENERAL] : named;
}

export function damageTypeIn(text: string): DamageType | "" {
  return WRITTEN.find(([, pattern]) => pattern.test(text))?.[0] ?? "";
}

export function readDefenses(text: string): DamageDefenses {
  const read: DamageDefenses = { values: [], immune: [], vulnerable: [] };
  let list: string[] | null = null;
  let waiting: string[] = [];
  for (const piece of text.split(/[,;.\n]/)) {
    const value = /\d+/.exec(piece)?.[0];
    const types = typesIn(piece);
    if (/imun/i.test(piece)) {
      list = read.immune;
    } else if (/vulner/i.test(piece)) {
      list = read.vulnerable;
    } else if (value) {
      list = null;
    }
    if (list) {
      list.push(...types);
    } else if (value) {
      read.values.push(...[...waiting, ...types].map((type) => ({ type, value: Number(value) })));
      waiting = [];
    } else {
      waiting.push(...types);
    }
  }
  return read;
}

export const creatureDefenses = (creature: Creature | undefined): DamageDefenses =>
  creature ? readDefenses(plainText(readText(creature.data, "resistencias"))) : NO_DEFENSES;

export const sheetDefenses = (data: CharacterData): DamageDefenses => ({
  ...NO_DEFENSES,
  values: resistances(data),
});

const covers = (type: string) => (entry: string) =>
  entry === GENERAL || entry === type || (entry === PARANORMAL && ELEMENTS.includes(type));

export function defenseAgainst(
  { values, immune, vulnerable, resistant = [] }: DamageDefenses,
  type: string,
) {
  const applies = covers(type);
  return {
    resistance: Math.max(
      0,
      ...values.filter((entry) => applies(entry.type)).map((entry) => entry.value),
    ),
    immune: immune.some(applies),
    vulnerable: vulnerable.some(applies),
    resistant: resistant.some(applies),
  };
}

export function damageTaken(amount: number, portion: DamagePortion, resistance: number): number {
  return Math.max(0, SUFFERED[portion](amount) - (portion === "nada" ? 0 : resistance));
}
