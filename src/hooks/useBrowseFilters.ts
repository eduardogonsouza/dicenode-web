import { useSearchParams } from "react-router";
import {
  activeCount,
  facetValues,
  optionCounts,
  passesFacets,
  readSelection,
  withToggled,
  withoutFilters,
} from "@/utils/catalog/facets";
import type { BrowseFacet, BrowseGroup, BrowseOrderOption, ChosenFilter } from "@/types/browse";

const ORDER_KEY = "ordem";

interface BrowseFiltersInput<T, O extends string> {
  all: readonly T[];
  found: readonly T[];
  facets: readonly BrowseFacet<T>[];
  orders: readonly BrowseOrderOption<O>[];
  defaultOrder: O;
}

export function useBrowseFilters<T, O extends string>({
  all,
  found,
  facets,
  orders,
  defaultOrder,
}: BrowseFiltersInput<T, O>) {
  const [params, setParams] = useSearchParams();
  const known = Object.fromEntries(facets.map((facet) => [facet.key, facetValues(all, facet)]));
  const selection = readSelection(params, known);
  const update = (next: URLSearchParams) => setParams(next, { replace: true, flushSync: true });

  const groups: BrowseGroup[] = facets.map((facet) => {
    const counts = optionCounts(found, facets, selection, facet);
    return {
      key: facet.key,
      label: facet.label,
      options: (known[facet.key] ?? []).map((value) => ({
        value,
        label: facet.labelOf(value),
        count: counts.get(value) ?? 0,
        element: facet.elementOf?.(value),
      })),
    };
  });

  const chosen: ChosenFilter[] = facets.flatMap((facet) =>
    (selection[facet.key] ?? []).map((value) => ({
      key: facet.key,
      value,
      label: facet.labelOf(value),
    })),
  );

  const setOrder = (value: O) => {
    const next = new URLSearchParams(params);
    if (value === defaultOrder) next.delete(ORDER_KEY);
    else next.set(ORDER_KEY, value);
    update(next);
  };

  const choose = (key: string, value: string | null) => {
    const next = withoutFilters(params, [key]);
    if (value !== null) next.set(key, value);
    update(next);
  };

  return {
    visible: found.filter((item) => passesFacets(item, facets, selection)),
    groups,
    selection,
    chosen,
    active: activeCount(selection),
    order: orders.find((option) => option.value === params.get(ORDER_KEY))?.value ?? defaultOrder,
    setOrder,
    choose,
    toggle: (key: string, value: string) => update(withToggled(params, key, value)),
    clear: () =>
      update(
        withoutFilters(
          params,
          facets.map((facet) => facet.key),
        ),
      ),
  };
}
