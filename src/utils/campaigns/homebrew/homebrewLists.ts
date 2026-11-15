import { z } from "zod";
import { parseJson } from "@/utils/storage";

export interface AbilityRow {
  name: string;
  description: string;
  nex: number;
}

export interface NexRow {
  nex: number;
  gains: string[];
}

const abilityRow = z.object({
  name: z.string().catch(""),
  description: z.string().catch(""),
  nex: z.number().catch(0),
});

const nexRow = z.object({ nex: z.number().catch(0), gains: z.array(z.string()).catch([]) });

const listOf = <T>(item: z.ZodType<T>) => z.array(item).catch([]);

export const writeList = (list: readonly unknown[]) => JSON.stringify(list);

export const readWords = (raw: string | undefined) =>
  parseJson(raw ?? null, listOf(z.string())) ?? [];

export const readAbilities = (raw: string | undefined): AbilityRow[] =>
  parseJson(raw ?? null, listOf(abilityRow)) ?? [];

export const readNexTable = (raw: string | undefined): NexRow[] =>
  parseJson(raw ?? null, listOf(nexRow)) ?? [];

export const readObject = (raw: string | undefined): Record<string, unknown> =>
  parseJson(raw ?? null, z.record(z.string(), z.unknown())) ?? {};
