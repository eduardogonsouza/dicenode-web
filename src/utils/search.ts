import { matchSorter, type KeyOption } from "match-sorter";

export interface Piece {
  text: string;
  hit: boolean;
}

const collator = new Intl.Collator("pt-BR", { usage: "search", sensitivity: "base" });

export function sameText(left: string, right: string): boolean {
  return collator.compare(left.trim(), right.trim()) === 0;
}

export function searchTerms(query: string): string[] {
  return query.trim().split(/\s+/).filter(Boolean);
}

export function searchBy<T>(items: readonly T[], query: string, keys: KeyOption<T>[]): T[] {
  const terms = searchTerms(query);
  if (terms.length === 0) {
    return [...items];
  }
  return terms.reduceRight<T[]>(
    (found, term) => matchSorter(found, term, { keys, threshold: matchSorter.rankings.CONTAINS }),
    [...items],
  );
}

export function findTerm(text: string, term: string, from = 0): number {
  for (let index = from; index + term.length <= text.length; index += 1) {
    if (collator.compare(text.slice(index, index + term.length), term) === 0) {
      return index;
    }
  }
  return -1;
}

function firstHit(text: string, terms: readonly string[]) {
  const found = terms
    .map((term) => ({ start: findTerm(text, term), length: term.length }))
    .filter((hit) => hit.start >= 0);
  return found.toSorted((left, right) => left.start - right.start)[0] ?? null;
}

function windowAround(text: string, start: number, end: number, radius: number) {
  const from = start - radius;
  const to = end + radius;
  const left = from <= 0 ? 0 : text.indexOf(" ", from) + 1 || start;
  const right = to >= text.length ? text.length : text.lastIndexOf(" ", to);
  return { left: Math.min(left, start), right: right < end ? end : right };
}

function markTerms(text: string, terms: readonly string[]): Piece[] {
  const pieces: Piece[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const hit = firstHit(text.slice(cursor), terms);
    if (!hit) {
      break;
    }
    const start = cursor + hit.start;
    if (start > cursor) {
      pieces.push({ text: text.slice(cursor, start), hit: false });
    }
    pieces.push({ text: text.slice(start, start + hit.length), hit: true });
    cursor = start + hit.length;
  }
  if (cursor < text.length) {
    pieces.push({ text: text.slice(cursor), hit: false });
  }
  return pieces;
}

export function snippetOf(
  texts: readonly string[],
  terms: readonly string[],
  radius = 70,
): Piece[] | null {
  const words = terms.filter(Boolean);
  for (const text of texts) {
    const hit = firstHit(text, words);
    if (!hit) {
      continue;
    }
    const { left, right } = windowAround(text, hit.start, hit.start + hit.length, radius);
    const pieces = markTerms(text.slice(left, right), words);
    return [
      ...(left > 0 ? [{ text: "…", hit: false }] : []),
      ...pieces,
      ...(right < text.length ? [{ text: "…", hit: false }] : []),
    ];
  }
  return null;
}
