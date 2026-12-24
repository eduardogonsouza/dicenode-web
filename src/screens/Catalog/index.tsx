import {
  IconAdjustmentsHorizontal,
  IconArrowLeft,
  IconArrowsExchange,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { IndexList } from "@/components/IndexList";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { SplitView } from "@/components/SplitView";
import { TextButton } from "@/components/TextButton";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useCatalogEntries, useOrdemCatalog } from "@/hooks/characters/queries";
import { describeError } from "@/api/describeError";
import { plural } from "@/utils/format";
import { findTerm, searchBy, searchTerms, snippetOf, type Piece } from "@/utils/search";
import { campaignUnit } from "@/utils/campaigns/resource";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { CatalogFilters, type FilterGroup } from "./components/CatalogFilters";
import { EntryLine } from "@/components/EntryLine";
import { CatalogKinds } from "./components/CatalogKinds";
import { GiveToSheet } from "./components/GiveToSheet";
import { searchableText } from "@/utils/catalog/details";
import { canGive } from "@/utils/catalog/give";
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
import { costOf, kindOf, kindsFor, type CatalogFacet, type KindSpec } from "@/utils/catalog/kinds";
import {
  costParam,
  matchesCost,
  parseCostChoice,
  type CostChoice,
} from "@/utils/catalog/powerCost";
import { HomebrewMark, Reading } from "@/components/Reading";
import { SearchPick } from "@/components/SearchPick";
import { Comparison } from "./components/Comparison";
import { scopeSuffix } from "@/utils/catalog/source";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { plainText } from "@/utils/richDoc";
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
function Snippet({ pieces }: { pieces: Piece[] }) {
  return (
    <span className="[font:400_var(--text-md)/1.45_var(--font-sans)] text-text [&_mark]:py-0 [&_mark]:px-[1px] [&_mark]:text-inherit [&_mark]:[background:color-mix(in_oklab,var(--brand)_75%,transparent)] [[aria-current=page]_&]:text-text [[aria-current=page]_&_mark]:[background:color-mix(in_oklab,var(--brand)_40%,transparent)]">
      {pieces.map((piece, index) =>
        piece.hit ? <mark key={index}>{piece.text}</mark> : piece.text,
      )}
    </span>
  );
}
function useCatalogBrowse(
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
  const facets = useMemo(() => kind.facets?.(catalog, unit) ?? [], [kind, catalog, unit]);
  const known = useMemo(
    () => Object.fromEntries(facets.map((facet) => [facet.key, facetValues(ofKind, facet)])),
    [facets, ofKind],
  );
  const [query, setQueryText] = useState(() => params.get(SEARCH) ?? "");
  const selection = readSelection(params, known);
  const cost = kind.cost ? parseCostChoice(params.get(COST)) : null;
  const found = ofKind.filter((entry) => !cost || matchesCost(costOf(entry, catalog), cost));
  const visible = found.filter((entry) => passesFacets(entry, facets, selection));
  const groups: FilterGroup[] = facets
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
interface CatalogBrowserProps {
  kind: KindSpec;
  kindChosen: boolean;
  kindSuffix: string;
  slug: string | undefined;
  entries: CatalogEntry[];
  catalog: OrdemCatalog;
  campaign: Campaign | null;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}
function CatalogBrowser({
  kind,
  kindChosen,
  kindSuffix,
  slug,
  entries,
  catalog,
  campaign,
  homebrew,
}: CatalogBrowserProps) {
  const resource = campaign?.resource ?? null;
  const unit = campaignUnit(resource);
  const browse = useCatalogBrowse(kind, entries, catalog, unit);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compare, setCompare] = useState<{ first: string; second: string | null } | null>(null);
  const [picking, setPicking] = useState(false);
  const entryOf = (slugOf: string | null | undefined) =>
    browse.ofKind.find((entry) => entry.slug === slugOf);
  const first = entryOf(compare?.first);
  const second = entryOf(compare?.second);
  const stopPicking = () => {
    setPicking(false);
    if (!second) {
      setCompare(null);
    }
  };
  const searching = !!browse.query.trim();
  const chosen = kindChosen || searching;
  const categories = kindsFor(Boolean(campaign));
  const specOf = (entry: CatalogEntry) =>
    categories.find((spec) => spec.kind === entry.kind) ?? kind;
  const listed = entries.filter((entry) => categories.some((spec) => spec.kind === entry.kind));
  const matches = searching
    ? searchBy(listed, browse.query, [
        (entry) => entry.name,
        (entry) => specOf(entry).label,
        (entry) => (specOf(entry).texts?.(entry, catalog) ?? []).map(plainText),
        (entry) => searchableText(entry.data),
      ])
    : browse.visible;
  const hasFilters = !searching && (browse.groups.length > 0 || browse.activeFilters > 0);
  const selected = searching
    ? (matches.find((entry) => entry.slug === slug && entry.kind === kind.kind) ?? matches[0])
    : slug
      ? browse.ofKind.find((entry) => entry.slug === slug)
      : browse.visible[0];
  const countLine = [
    plural(browse.visible.length, kind.singular.toLowerCase(), kind.label.toLowerCase()),
    ...browse.chosen,
  ].join(" · ");
  const filters = (
    <CatalogFilters
      groups={browse.groups}
      selection={browse.selection}
      cost={browse.cost}
      unit={unit}
      active={browse.activeFilters > 0}
      onToggle={browse.toggle}
      onCost={browse.setCost}
      onClear={browse.clearFilters}
    />
  );
  const results = (
    <div className="rounded-lg flex flex-col h-full min-h-0 text-text bg-surface [box-shadow:var(--shadow-md)]">
      <div className="grid gap-2 p-[14px_14px_10px] [border-bottom:1px_solid_var(--line)]">
        <p
          className="m-0 [font:600_var(--text-md)/1.3_var(--font-sans)] text-muted"
          aria-live="polite"
        >
          {searching
            ? plural(matches.length, "resultado no catálogo", "resultados no catálogo")
            : countLine}
        </p>
        <div className="flex flex-wrap gap-2 empty:hidden">
          {hasFilters && (
            <Button tone="secondary" onClick={() => setFiltersOpen(true)}>
              <IconAdjustmentsHorizontal aria-hidden="true" />
              {browse.activeFilters > 0 ? `Filtros · ${browse.activeFilters}` : "Filtros"}
            </Button>
          )}
          {homebrew.listKind && (
            <Button
              tone="secondary"
              disabled={homebrew.creating}
              onClick={() => homebrew.listKind && homebrew.create(homebrew.listKind)}
            >
              <IconPlus aria-hidden="true" />
              Criar homebrew
            </Button>
          )}
        </div>
      </div>
      {matches.length > 0 ? (
        <IndexList
          label={searching ? "Resultados" : kind.label}
          items={matches}
          getKey={(entry) => entry.id}
          getName={(entry) => entry.name}
          getDetail={(entry) => {
            const spec = specOf(entry);
            const snippet = searching && browse.snippetFor(entry, spec);
            return (
              <>
                {searching && (
                  <span className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
                    {spec.singular}
                  </span>
                )}
                {entry.campaignId && <HomebrewMark campaignName={campaign?.name} />}
                <EntryLine
                  line={
                    spec.line?.(entry, catalog, unit) ?? {
                      element: null,
                      parts: [],
                    }
                  }
                  className="[font:500_var(--text-md)/1.35_var(--font-sans)]"
                />
                {snippet && <Snippet pieces={snippet} />}
              </>
            );
          }}
          getHref={(entry) => `/catalogo/${specOf(entry).path}/${entry.slug}${browse.suffix}`}
          selectedKey={selected?.id ?? null}
        />
      ) : (
        <div className="grid [justify-items:start] gap-2 py-4.5 px-3.5 [&_p]:m-0 [&_p]:[font:600_var(--text-control)/1.3_var(--font-sans)]">
          {searching ? (
            <>
              <p>Nada com “{browse.query.trim()}”.</p>
              <TextButton onClick={browse.clearAll}>
                <IconX aria-hidden="true" />
                Limpar busca
              </TextButton>
            </>
          ) : browse.activeFilters > 0 ? (
            <>
              <p>Nada com esses filtros.</p>
              <TextButton onClick={browse.clearFilters}>
                <IconX aria-hidden="true" />
                Tirar filtros
              </TextButton>
            </>
          ) : (
            <p>Ainda não há nada nesta parte do catálogo.</p>
          )}
        </div>
      )}
    </div>
  );
  const picker = first && (
    <Dialog
      open={picking}
      onOpenChange={(open) => !open && stopPicking()}
      title={`Comparar ${first.name} com`}
    >
      <SearchPick
        label={`Buscar em ${kind.label}`}
        items={browse.ofKind.filter((entry) => entry.slug !== first.slug)}
        keys={[(entry) => entry.name]}
        idOf={(entry) => entry.slug}
        nameOf={(entry) => entry.name}
        detailOf={(entry) => (
          <EntryLine line={kind.line?.(entry, catalog, unit) ?? { element: null, parts: [] }} />
        )}
        reading={(entry) => (
          <Button
            tone="primary"
            onClick={() => {
              setCompare({ first: first.slug, second: entry.slug });
              setPicking(false);
            }}
          >
            Comparar com {entry.name}
          </Button>
        )}
      />
    </Dialog>
  );
  if (first && second) {
    return (
      <div className="[container:catalog/inline-size] flex [flex:1_0_auto] flex-col min-w-0">
        <Comparison
          entries={[first, second]}
          kind={kind}
          catalog={catalog}
          all={entries}
          campaignName={campaign?.name}
          resource={resource}
          onSwap={() => setPicking(true)}
          onLeave={() => setCompare(null)}
        />
        {picker}
      </div>
    );
  }
  return (
    <div className="[container:catalog/inline-size] flex [flex:1_0_auto] flex-col min-w-0">
      {picker}
      <div role="search" className="mb-5">
        <SearchField
          icon
          tone="desk"
          className="[&_input]:h-14 [&_input]:text-[length:var(--text-lg)]"
          label="Pesquisar em todo o catálogo"
          placeholder="Busque uma regra, ritual, arma…"
          value={browse.query}
          onChange={browse.setQuery}
        />
      </div>
      <div
        className="grid [flex:1_0_auto] grid-cols-1 gap-6 @min-[640px]/catalog:grid-cols-[200px_minmax(0,1fr)]"
        data-chosen={chosen || undefined}
      >
        <div className="self-start @min-[640px]/catalog:sticky @min-[640px]/catalog:top-[calc(var(--shell-bar)_+_16px)] @max-[640px]/catalog:in-data-chosen:hidden">
          <CatalogKinds
            kinds={categories}
            entries={searching ? matches : listed}
            current={searching ? null : kind}
            suffix={kindSuffix}
          />
        </div>
        <div className="flex flex-col gap-2 min-w-0 @max-[640px]/catalog:not-in-data-chosen:hidden">
          {!slug && !searching && (
            <Link
              to={`/catalogo${kindSuffix}`}
              className="hidden self-start items-center gap-1.5 min-h-11 [font:700_var(--text-sm)/1_var(--font-sans)] text-text underline [text-underline-offset:4px] @max-[640px]/catalog:inline-flex"
            >
              <IconArrowLeft aria-hidden="true" />
              Categorias
            </Link>
          )}
          <SplitView
            open={Boolean(slug)}
            back={{
              to: `/catalogo/${kind.path}${browse.suffix}`,
              label: searching ? "Resultados" : kind.label,
            }}
            list={results}
            detail={
              selected ? (
                <Reading
                  key={selected.id}
                  entry={selected}
                  kind={specOf(selected)}
                  catalog={catalog}
                  entries={entries}
                  campaignName={campaign?.name}
                  resource={resource}
                  actions={
                    <>
                      {canGive(selected) && <GiveToSheet entry={selected} campaign={campaign} />}
                      {selected.kind === kind.kind && browse.ofKind.length > 1 && (
                        <Button
                          tone="secondary"
                          onClick={() => {
                            setCompare({ first: selected.slug, second: null });
                            setPicking(true);
                          }}
                        >
                          <IconArrowsExchange aria-hidden="true" />
                          Comparar
                        </Button>
                      )}
                      {selected.kind === kind.kind && homebrew.readingActions(selected)}
                    </>
                  }
                />
              ) : (
                !searching && slug && <Notice>Nada com esse nome nesta parte do catálogo.</Notice>
              )
            }
          />
        </div>
      </div>
      {hasFilters && (
        <Dialog open={filtersOpen} onOpenChange={setFiltersOpen} title="Filtros" side>
          {filters}
          <DialogActions>
            <Button tone="primary" onClick={() => setFiltersOpen(false)}>
              Ver {plural(browse.visible.length, "resultado", "resultados")}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </div>
  );
}
export function CatalogPage() {
  const { kindPath, slug } = useParams();
  const [params] = useSearchParams();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const entries = useCatalogEntries(scope?.id ?? null);
  const { catalog } = useOrdemCatalog(scope?.id ?? null);
  const kind = kindOf(kindPath, Boolean(scope));
  const homebrew = useCatalogHomebrew(scope, kind);
  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  return (
    <>
      <PageHeader title="Catálogo" />
      {entries.isPending && <Notice tone="status">Abrindo o catálogo…</Notice>}
      {entries.isError && (
        <Notice tone="alert" onRetry={() => void entries.refetch()}>
          {describeError(entries.error)}
        </Notice>
      )}
      {homebrew.createError && <Notice tone="alert">{homebrew.createError}</Notice>}
      {entries.data && (
        <AssetScope campaignId={scope?.id ?? null}>
          <CatalogBrowser
            key={kind.kind}
            kind={kind}
            kindChosen={kindPath !== undefined}
            kindSuffix={scopeSuffix(params)}
            slug={slug}
            entries={entries.data}
            catalog={catalog}
            campaign={scope}
            homebrew={homebrew}
          />
        </AssetScope>
      )}
      {homebrew.dialogs}
    </>
  );
}
