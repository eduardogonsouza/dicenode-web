export type Selection = Readonly<Record<string, readonly string[]>>;

export interface Facet<T> {
  key: string;
  valueOf: (item: T) => string | readonly string[] | null;
  labelOf: (value: string) => string;
  order?: readonly string[];
}

function valuesOf<T>(facet: Facet<T>, item: T): readonly string[] {
  const value = facet.valueOf(item);
  if (value === null) {
    return [];
  }
  return typeof value === "string" ? [value] : value;
}

export function passesFacets<T>(
  item: T,
  facets: readonly Facet<T>[],
  selection: Selection,
  skipKey?: string,
): boolean {
  return facets.every((facet) => {
    const chosen = selection[facet.key] ?? [];
    if (facet.key === skipKey || chosen.length === 0) {
      return true;
    }
    return valuesOf(facet, item).some((value) => chosen.includes(value));
  });
}

export function optionCounts<T>(
  items: readonly T[],
  facets: readonly Facet<T>[],
  selection: Selection,
  facet: Facet<T>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!passesFacets(item, facets, selection, facet.key)) {
      continue;
    }
    for (const value of valuesOf(facet, item)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return counts;
}

export function facetValues<T>(items: readonly T[], facet: Facet<T>): string[] {
  const order = facet.order ?? [];
  const rank = (value: string) => {
    const index = order.indexOf(value);
    return index === -1 ? order.length : index;
  };
  const values = new Set(items.flatMap((item) => valuesOf(facet, item)));
  return [...values].toSorted(
    (left, right) =>
      rank(left) - rank(right) || facet.labelOf(left).localeCompare(facet.labelOf(right), "pt-BR"),
  );
}

export function readSelection(
  params: URLSearchParams,
  known: Readonly<Record<string, readonly string[]>>,
): Selection {
  const selection: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(known)) {
    const chosen = (params.get(key) ?? "").split(",").filter((value) => values.includes(value));
    if (chosen.length > 0) {
      selection[key] = chosen;
    }
  }
  return selection;
}

export function withToggled(params: URLSearchParams, key: string, value: string): URLSearchParams {
  const next = new URLSearchParams(params);
  const current = (params.get(key) ?? "").split(",").filter(Boolean);
  const chosen = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
  if (chosen.length > 0) {
    next.set(key, chosen.join(","));
  } else {
    next.delete(key);
  }
  return next;
}

export function withoutFilters(params: URLSearchParams, keys: readonly string[]): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of keys) {
    next.delete(key);
  }
  return next;
}

export function activeCount(selection: Selection): number {
  return Object.values(selection).reduce((total, values) => total + values.length, 0);
}
