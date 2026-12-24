import { z } from "zod";

export const MAX_TEXT = 160;
const HEX_COLOR = /^#[\da-f]{6}$/i;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export const number = (fallback: number, min: number, max: number) =>
  z
    .number()
    .catch(fallback)
    .transform((value) => clamp(value, min, max));

export const integer = (fallback: number, min: number, max: number) =>
  number(fallback, min, max).transform(Math.round);

export const flag = (fallback: boolean) => z.boolean().catch(fallback);

export const text = (fallback: string, max = MAX_TEXT) =>
  z
    .string()
    .catch("")
    .transform((value) => value.trim().slice(0, max) || fallback);

export const optionalText = z
  .string()
  .catch("")
  .transform((value) => value.trim().slice(0, MAX_TEXT) || null);

export const color = (fallback: string) =>
  z.string().trim().toLowerCase().regex(HEX_COLOR).catch(fallback);

export function list<T>(item: z.ZodType<T>, limit: number) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((entries) =>
      entries.slice(0, limit).flatMap((entry) => {
        const parsed = item.safeParse(entry);
        return parsed.success ? [parsed.data] : [];
      }),
    );
}

export const uniqueStrings = (limit: number) =>
  list(optionalText, Number.POSITIVE_INFINITY).transform((values) =>
    [...new Set(values.filter((value) => value !== null))].slice(0, limit),
  );

export function withDefaults<T extends z.ZodType>(schema: T) {
  return schema.catch(() => schema.parse({}));
}

export const requiredText = (max = MAX_TEXT) =>
  z
    .string()
    .transform((value) => value.slice(0, max).trim())
    .pipe(z.string().min(1));

export const freeText = (max: number) =>
  z
    .string()
    .catch("")
    .transform((value) => value.slice(0, max));

export const looseNumber = (fallback: number, min = -Infinity, max = Infinity) =>
  z.coerce
    .number()
    .catch(fallback)
    .transform((value) => clamp(value, min, max));

export const looseInteger = (fallback: number, min: number, max: number) =>
  looseNumber(fallback, min, max).transform(Math.round);

export function asObject(input: unknown): object {
  return typeof input === "object" && input !== null && !Array.isArray(input) ? input : {};
}
