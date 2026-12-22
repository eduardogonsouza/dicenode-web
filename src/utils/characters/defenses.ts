import { plainText } from "@/utils/richDoc";
import { skills } from "@/utils/ordem/skills";
import type { CharacterData, InventoryItem } from "@/types/character";
import { skillBonus } from "./sheet";

interface DefensePart {
  label: string;
  value: number;
}

interface Resistance {
  type: string;
  value: number;
  source?: string;
}

export const RESISTANCE_TYPES = [
  "Dano",
  "Balístico",
  "Corte",
  "Impacto",
  "Perfuração",
  "Fogo",
  "Frio",
  "Eletricidade",
  "Químico",
  "Mental",
  "Conhecimento",
  "Energia",
  "Morte",
  "Sangue",
  "Medo",
  "Paranormal",
] as const;

export const BASE_DEFENSE = 10;
const DEFENSE_BONUS = /\+(\d+) (?:de|em|na) Defesa/;
const RESISTANCE = /resistência (?:a |à )?(mental|[A-ZÀ-Ú][a-zà-ú]+|dano) (\d+)/g;

const inUse = (data: CharacterData) => data.inventory.items.filter((item) => item.equipped);

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function itemDefense(item: InventoryItem): number {
  const worn = item.kind === "protecao" ? (item.defense ?? 0) : 0;
  const cursed = (item.upgrades ?? []).reduce(
    (total, upgrade) =>
      total + Number(DEFENSE_BONUS.exec(plainText(upgrade.description))?.[1] ?? 0),
    0,
  );
  return worn + cursed;
}

export function defenseParts(data: CharacterData): DefensePart[] {
  const items = inUse(data)
    .map((item) => ({ label: item.name, value: itemDefense(item) }))
    .filter((part) => part.value !== 0);
  return [
    { label: "base", value: BASE_DEFENSE },
    { label: "Agilidade", value: data.attributes.agi },
    ...items,
    ...(data.defenses.bonus === 0 ? [] : [{ label: "outros", value: data.defenses.bonus }]),
  ];
}

export function defense(data: CharacterData): number {
  return defenseParts(data).reduce((total, part) => total + part.value, 0);
}

const skillByKey = (key: string) => skills.find((skill) => skill.key === key);

export function reflexBonus(data: CharacterData): number {
  const reflexes = skillByKey("reflexos");
  return reflexes ? skillBonus(data, reflexes) : 0;
}

export function dodge(data: CharacterData): number {
  return defense(data) + reflexBonus(data);
}

export function block(data: CharacterData): number {
  const fortitude = skillByKey("fortitude");
  return fortitude ? skillBonus(data, fortitude) : 0;
}

export function itemResistances(data: CharacterData): Resistance[] {
  return inUse(data).flatMap((item) =>
    (item.upgrades ?? []).flatMap((upgrade) =>
      [...plainText(upgrade.description).matchAll(RESISTANCE)].map((match) => ({
        type: capitalized(match[1] ?? ""),
        value: Number(match[2]),
        source: `${upgrade.name}, ${item.name}`,
      })),
    ),
  );
}

export function resistances(data: CharacterData): Resistance[] {
  return [...itemResistances(data), ...data.defenses.resistances];
}
