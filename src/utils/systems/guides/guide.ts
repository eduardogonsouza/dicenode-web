import type { z } from "zod";
import type { BlockSheet } from "@/types/blockSheet";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";

export interface GuideChoices {
  name: string;
  player: string;
}

export type GuideBook = readonly CatalogEntry[];

interface GuideStep<Choices> {
  label: string;
  title: string;
  lead: string | ((choices: Choices, book: GuideBook) => string);
  canWait?: boolean;
}

interface GuidePick<Choices> {
  key: keyof Choices;
  kind: string;
  lost: string;
}

export interface Guide<Choices extends GuideChoices> {
  steps: readonly GuideStep<Choices>[];
  picks: readonly GuidePick<Choices>[];
  usable?: (entry: CatalogEntry) => boolean;
  fit?: (choices: Choices, book: GuideBook) => Choices;
  choices: z.ZodType<Choices>;
  blank: (campaign?: Pick<Campaign, "system" | "rules">) => Choices;
  missing: (choices: Choices, book: GuideBook) => (string | null)[];
  build: (choices: Choices, book: GuideBook) => BlockSheet;
}

export const pickedEntry = (book: GuideBook, kind: string, id: string | null) =>
  book.find((entry) => entry.kind === kind && entry.id === id) ?? null;

export function settle<Choices extends GuideChoices>(
  { picks, usable = () => true, fit = (choices) => choices }: Guide<Choices>,
  choices: Choices,
  entries: GuideBook,
): { choices: Choices; book: GuideBook; lost: string[] } {
  const book = entries.filter(usable);
  const gone = picks.filter(
    ({ key, kind }) => choices[key] && !pickedEntry(book, kind, String(choices[key])),
  );
  const kept = { ...choices, ...Object.fromEntries(gone.map(({ key }) => [key, null])) };
  return { choices: fit(kept, book), book, lost: gone.map(({ lost }) => lost) };
}

export const splitList = (text: string): string[] =>
  text
    .split(/[,;]\s*(?![^(]*\))/)
    .map((part) => part.trim())
    .filter(Boolean);
