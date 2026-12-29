import type { ConditionDef } from "@/types/ordem";
import { plainText } from "@/utils/richDoc";
import { sameText } from "@/utils/search";

const masculine = (name: string) => name.trim().replace(/a$/i, "o");

export function conditionEffect(conditions: readonly ConditionDef[], name: string): string | null {
  const found =
    conditions.find((condition) => sameText(condition.name, name)) ??
    conditions.find((condition) => sameText(masculine(condition.name), masculine(name)));
  return found ? plainText(found.description).trim() || null : null;
}
