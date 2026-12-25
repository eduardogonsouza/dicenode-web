import {
  IconArrowLeft,
  IconArrowsExchange,
  IconFilter,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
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
import { EntryIndex } from "./components/EntryIndex";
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
  kindSuffix: string;
  slug: string | undefined;
  entries: CatalogEntry[];
  catalog: OrdemCatalog;
  campaign: Campaign | null;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}
function CatalogBrowser({
  kind,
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
    <div className="min-w-0 max-md:in-data-reading:hidden">
      <p className="sr-only" aria-live="polite">
        {searching
          ? plural(matches.length, "resultado no catálogo", "resultados no catálogo")
          : countLine}
      </p>
      {matches.length > 0 ? (
        <EntryIndex
          label={searching ? "Resultados" : kind.label}
          entries={matches}
          detailOf={(entry) => {
            const spec = specOf(entry);
            const snippet = searching && browse.snippetFor(entry, spec);
            const line = spec.line?.(entry, catalog, unit) ?? { element: null, parts: [] };
            return (
              <>
                <EntryLine
                  line={searching ? { ...line, parts: [spec.singular, ...line.parts] } : line}
                  className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted"
                />
                {entry.campaignId && <HomebrewMark campaignName={campaign?.name} />}
                {snippet && <Snippet pieces={snippet} />}
              </>
            );
          }}
          hrefOf={(entry) => `/catalogo/${specOf(entry).path}/${entry.slug}${browse.suffix}`}
          selectedId={selected?.id ?? null}
        />
      ) : (
        <div className="grid justify-items-start gap-2 px-3 py-2.5 [&_p]:m-0 [&_p]:[font:600_var(--text-lg)/1.35_var(--font-sans)]">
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
      <div className="min-w-0">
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
    <div className="min-w-0">
      {picker}
      <div role="search" className="flex items-stretch gap-2 mb-3.5">
        <SearchField
          icon
          tone="desk"
          className="flex-1 min-w-0 [&_input]:h-12 [&_input]:pl-11 [&_input]:text-[length:var(--text-control)] [&>svg]:left-3.5 [&>svg]:size-5"
          label="Pesquisar em todo o catálogo"
          placeholder="Busque uma regra, ritual, item…"
          value={browse.query}
          onChange={browse.setQuery}
        />
        {hasFilters && (
          <Button
            tone="secondary"
            className="min-w-12 max-md:px-3"
            aria-label={browse.activeFilters > 0 ? `Filtros · ${browse.activeFilters}` : "Filtros"}
            onClick={() => setFiltersOpen(true)}
          >
            <IconFilter aria-hidden="true" />
            {browse.activeFilters > 0 && browse.activeFilters}
          </Button>
        )}
        {homebrew.listKind && (
          <Button
            tone="secondary"
            className="min-w-12 max-md:px-3"
            aria-label="Criar homebrew"
            disabled={homebrew.creating}
            onClick={() => homebrew.listKind && homebrew.create(homebrew.listKind)}
          >
            <IconPlus aria-hidden="true" />
            <span className="max-md:hidden">Criar homebrew</span>
          </Button>
        )}
      </div>
      <div
        className="grid grid-cols-1 items-start gap-3.5 md:gap-4 md:grid-cols-[170px_230px_minmax(0,1fr)] min-[1081px]:grid-cols-[200px_280px_minmax(0,1fr)]"
        data-reading={slug ? "" : undefined}
      >
        <div className="contents max-md:in-data-reading:hidden">
          <CatalogKinds
            kinds={categories}
            entries={searching ? matches : listed}
            current={searching ? null : kind}
            suffix={kindSuffix}
          />
        </div>
        {results}
        <div className="grid grid-cols-1 gap-3.5 min-w-0 md:[&>article]:min-h-85 md:sticky md:top-6 md:max-h-[calc(100dvh-48px)] md:overflow-y-auto max-md:not-in-data-reading:hidden [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]">
          <Link
            to={`/catalogo/${kind.path}${browse.suffix}`}
            className={buttonClass("secondary", "justify-self-start md:hidden")}
          >
            <IconArrowLeft aria-hidden="true" />
            {searching ? "Resultados" : kind.label}
          </Link>
          {selected ? (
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
          )}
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
      <PageTitle title="Catálogo" />
      <h1 className="sr-only">Catálogo</h1>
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
