import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { CatalogFilterGroup } from "@/screens/Catalog/components/CatalogFilters";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import {
  activeCount,
  facetValues,
  optionCounts,
  passesFacets,
  readSelection,
  withoutFilters,
  withToggled,
  type Selection,
} from "@/utils/catalog/facets";
import { costOf, type CatalogFacet, type KindSpec } from "@/utils/catalog/kinds";
import {
  costParam,
  matchesCost,
  parseCostChoice,
  type CostChoice,
} from "@/utils/catalog/powerCost";
import { plainText } from "@/utils/richDoc";
import { findTerm, searchTerms, snippetOf } from "@/utils/search";

const SEARCH = "q";
const COST = "custo";
function sortEntries(entries: CatalogEntry[], kind: KindSpec, catalog: OrdemCatalog) {
  const order = kind.order;
  return entries.toSorted(
    (left, right) =>
      (order ? order(left, catalog) - order(right, catalog) : 0) ||
      left.name.localeCompare(right.name, "pt-BR"),
  );
}
function withParam(params: URLSearchParams, key: string, value: string | null) {
  const next = new URLSearchParams(params);
  if (value) {
    next.set(key, value);
  } else {
    next.delete(key);
  }
  return next;
}
function costName(cost: CostChoice | null, unit: string) {
  if (cost?.kind === "none") {
    return "Sem custo";
  }
  return cost?.kind === "max" ? `Até ${cost.max} ${unit}` : null;
}
function chosenLabels(facets: readonly CatalogFacet[], selection: Selection) {
  return facets.flatMap((facet) => (selection[facet.key] ?? []).map(facet.labelOf));
}
export function useCatalogBrowse(
  kind: KindSpec,
  entries: CatalogEntry[],
  catalog: OrdemCatalog,
  unit: string,
) {
  const [params, setParams] = useSearchParams();
  const ofKind = useMemo(
    () =>
      sortEntries(
        entries.filter((entry) => entry.kind === kind.kind),
        kind,
        catalog,
      ),
    [entries, kind, catalog],
  );
  const facets = useMemo(
    () => kind.facets?.(catalog, unit, ofKind) ?? [],
    [kind, catalog, unit, ofKind],
  );
  const known = useMemo(
    () => Object.fromEntries(facets.map((facet) => [facet.key, facetValues(ofKind, facet)])),
    [facets, ofKind],
  );
  const [query, setQueryText] = useState(() => params.get(SEARCH) ?? "");
  const selection = readSelection(params, known);
  const cost = kind.cost ? parseCostChoice(params.get(COST)) : null;
  const found = ofKind.filter((entry) => !cost || matchesCost(costOf(entry, catalog), cost));
  const visible = found.filter((entry) => passesFacets(entry, facets, selection));
  const groups: CatalogFilterGroup[] = facets
    .map((facet) => {
      const counts = optionCounts(found, facets, selection, facet);
      return {
        facet,
        options: (known[facet.key] ?? []).map((value) => ({
          value,
          label: facet.labelOf(value),
          count: counts.get(value) ?? 0,
        })),
      };
    })
    .filter((group) => group.options.length > 1 || (selection[group.facet.key]?.length ?? 0) > 0);
  const costLabel = costName(cost, unit);
  const chosen = [...chosenLabels(facets, selection), ...(costLabel ? [costLabel] : [])];
  const terms = searchTerms(query);
  const update = (next: URLSearchParams) =>
    setParams(next, {
      replace: true,
      flushSync: true,
    });
  const filterKeys = [...facets.map((facet) => facet.key), COST];
  const suffix = params.toString() ? `?${params.toString()}` : "";
  return {
    ofKind,
    visible,
    groups,
    selection,
    cost,
    query,
    chosen,
    suffix,
    activeFilters: activeCount(selection) + (costLabel ? 1 : 0),
    snippetFor: (entry: CatalogEntry, spec: KindSpec) => {
      const missing = terms.filter((term) => findTerm(entry.name, term) < 0);
      const texts = (spec.texts?.(entry, catalog) ?? []).map(plainText);
      return missing.length > 0 ? snippetOf(texts, missing) : null;
    },
    setQuery: (value: string) => {
      setQueryText(value);
      update(withParam(params, SEARCH, value.trim() ? value : null));
    },
    toggle: (key: string, value: string) => update(withToggled(params, key, value)),
    setCost: (choice: CostChoice) => update(withParam(params, COST, costParam(choice))),
    clearFilters: () => update(withoutFilters(params, filterKeys)),
    clearAll: () => {
      setQueryText("");
      update(withoutFilters(params, [...filterKeys, SEARCH]));
    },
  };
}
