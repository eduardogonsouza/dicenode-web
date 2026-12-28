import { asObject } from "@/utils/schema";
import { sameText } from "@/utils/search";
import type { RawItem, Reading } from "@/types/transfer";

export interface Option {
  value: string;
  label: string;
}

const LEADING_NUMBER = /^\s*([+-]?\d+(?:[.,]\d+)?)/;

export const recordOf = (value: unknown) => asObject(value) as RawItem;

export const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export function textOf(value: unknown): string {
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.trim() : "";
}

export function numberOf(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const digits = typeof value === "string" ? LEADING_NUMBER.exec(value)?.[1] : undefined;
  return digits ? Number(digits.replace(",", ".")) : null;
}

const isFilled = (value: unknown) =>
  typeof value === "object" && value !== null
    ? Object.keys(value).length > 0
    : value !== null && value !== undefined && value !== "";

export function warnUnread(warnings: string[], field: string, given: unknown, read: unknown) {
  if (isFilled(given) && !isFilled(read)) warnings.push(`Não deu para ler “${field}”`);
}

export const optionValue = (options: readonly Option[], given: string) =>
  options.find(({ value, label }) => value === given || sameText(label, given))?.value ?? null;

export const imageIdOf = (item: RawItem) => textOf(item.imageAssetId) || null;

export const isComplete = (item: RawItem) => Object.keys(recordOf(item.dados)).length > 0;

export function reading<T>(
  item: RawItem,
  detail: string,
  result: { draft: T; warnings?: string[] } | { problem: string },
): Reading<T> {
  const name = textOf(item.nome);
  const problem = "problem" in result ? result.problem : name ? null : "Sem nome";
  return {
    name,
    detail,
    draft: "draft" in result && !problem ? result.draft : null,
    warnings: "draft" in result ? (result.warnings ?? []) : [],
    problem,
    imageName: textOf(item.imagem) || null,
  };
}
