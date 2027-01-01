import { plainText } from "@/utils/richDoc";
import { sameText } from "@/utils/search";

interface DescribedCondition {
  name: string;
  description: string;
}

const LEVEL = /^(.*?)\s*(\d+)$/;

const masculine = (name: string) => name.trim().replace(/a$/i, "o");

export function readCondition(written: string): { name: string; level: number | null } {
  const [, name, level] = LEVEL.exec(written.trim()) ?? [];
  return name ? { name, level: Number(level) } : { name: written.trim(), level: null };
}

export function sameCondition(left: string, right: string): boolean {
  return sameText(left, right) || sameText(masculine(left), masculine(right));
}

export const toggled = (names: readonly string[], name: string): string[] =>
  names.includes(name) ? names.filter((known) => known !== name) : [...names, name];

export function conditionEffect(
  conditions: readonly DescribedCondition[],
  name: string,
): string | null {
  const base = readCondition(name).name;
  const found =
    conditions.find((condition) => sameText(condition.name, name)) ??
    conditions.find((condition) => sameCondition(condition.name, name)) ??
    conditions.find((condition) => sameCondition(condition.name, base));
  return found ? plainText(found.description).trim() || null : null;
}
