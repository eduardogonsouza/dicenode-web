import { matchSorter, type KeyOption } from "match-sorter";

export function searchBy<T>(items: readonly T[], query: string, keys: KeyOption<T>[]): T[] {
  const terms = query.trim().split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return [...items];
  }
  return terms.reduceRight<T[]>(
    (found, term) => matchSorter(found, term, { keys, threshold: matchSorter.rankings.CONTAINS }),
    [...items],
  );
}
