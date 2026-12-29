import type { z } from "zod";

export function parseJson<T>(raw: string | null, schema: z.ZodType<T>): T | null {
  if (raw === null) {
    return null;
  }
  try {
    return schema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}

export function readStored<T>(key: string, schema: z.ZodType<T>): T | null {
  try {
    return parseJson(localStorage.getItem(key), schema);
  } catch {
    return null;
  }
}

export function storedTexts(prefix: string): string[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => localStorage.getItem(key) ?? "");
  } catch {
    return [];
  }
}

export function writeStored(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStored(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}
