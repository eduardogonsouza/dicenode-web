import { readNumeric } from "@/domain/read";

export type AttributeKey = "agi" | "for" | "int" | "pre" | "vig";
export type Attribute = "AGI" | "FOR" | "INT" | "PRE" | "VIG";

export interface SkillSpec {
  key: string;
  label: string;
  attribute: Attribute;
  trainedOnly?: boolean;
  loadPenalty?: boolean;
}

export const ATTRIBUTE_KEYS: AttributeKey[] = ["agi", "for", "int", "pre", "vig"];

export const attributes: Array<{ key: AttributeKey; short: Attribute; label: string }> = [
  { key: "agi", short: "AGI", label: "Agilidade" },
  { key: "for", short: "FOR", label: "Força" },
  { key: "int", short: "INT", label: "Intelecto" },
  { key: "pre", short: "PRE", label: "Presença" },
  { key: "vig", short: "VIG", label: "Vigor" },
];

export const skills: SkillSpec[] = [
  { key: "acrobacia", label: "Acrobacia", attribute: "AGI", loadPenalty: true },
  { key: "adestramento", label: "Adestramento", attribute: "PRE", trainedOnly: true },
  { key: "artes", label: "Artes", attribute: "PRE", trainedOnly: true },
  { key: "atletismo", label: "Atletismo", attribute: "FOR" },
  { key: "atualidades", label: "Atualidades", attribute: "INT" },
  { key: "ciencias", label: "Ciências", attribute: "INT", trainedOnly: true },
  { key: "crime", label: "Crime", attribute: "AGI", trainedOnly: true, loadPenalty: true },
  { key: "diplomacia", label: "Diplomacia", attribute: "PRE" },
  { key: "enganacao", label: "Enganação", attribute: "PRE" },
  { key: "fortitude", label: "Fortitude", attribute: "VIG" },
  { key: "furtividade", label: "Furtividade", attribute: "AGI", loadPenalty: true },
  { key: "iniciativa", label: "Iniciativa", attribute: "AGI" },
  { key: "intimidacao", label: "Intimidação", attribute: "PRE" },
  { key: "intuicao", label: "Intuição", attribute: "PRE" },
  { key: "investigacao", label: "Investigação", attribute: "INT" },
  { key: "luta", label: "Luta", attribute: "FOR" },
  { key: "medicina", label: "Medicina", attribute: "INT" },
  { key: "ocultismo", label: "Ocultismo", attribute: "INT", trainedOnly: true },
  { key: "percepcao", label: "Percepção", attribute: "PRE" },
  { key: "pilotagem", label: "Pilotagem", attribute: "AGI", trainedOnly: true },
  { key: "pontaria", label: "Pontaria", attribute: "AGI" },
  { key: "profissao", label: "Profissão", attribute: "INT", trainedOnly: true },
  { key: "reflexos", label: "Reflexos", attribute: "AGI" },
  { key: "religiao", label: "Religião", attribute: "PRE", trainedOnly: true },
  { key: "sobrevivencia", label: "Sobrevivência", attribute: "INT" },
  { key: "tatica", label: "Tática", attribute: "INT", trainedOnly: true },
  { key: "tecnologia", label: "Tecnologia", attribute: "INT", trainedOnly: true },
  { key: "vontade", label: "Vontade", attribute: "PRE" },
];

export const elements: Array<{ value: string; label: string; color: string }> = [
  { value: "real", label: "Real", color: "#a3b2c9" },
  { value: "sangue", label: "Sangue", color: "#e0374a" },
  { value: "morte", label: "Morte", color: "#8d8d8d" },
  { value: "conhecimento", label: "Conhecimento", color: "#e9ad4f" },
  { value: "energia", label: "Energia", color: "#7b4fe0" },
  { value: "medo", label: "Medo", color: "#3aa76d" },
];

export function elementColor(value: unknown): string {
  return elements.find((entry) => entry.value === value)?.color ?? "#4a5d7a";
}

export function elementLabel(value: unknown): string | null {
  return elements.find((entry) => entry.value === value)?.label ?? null;
}

export function skillTotal(data: Record<string, unknown>, skill: SkillSpec): number {
  return (
    readNumeric(data[`sk_${skill.key}_treino`], 0) + readNumeric(data[`sk_${skill.key}_outros`], 0)
  );
}

export function activeSkills(data: Record<string, unknown>): SkillSpec[] {
  return skills.filter(
    (skill) => data[`sk_${skill.key}`] === true || skillTotal(data, skill) !== 0,
  );
}
