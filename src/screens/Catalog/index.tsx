import { IconAdjustmentsHorizontal, IconPlus, IconX } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { Navigate, useParams, useSearchParams } from "react-router";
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
import { homebrewKindOf } from "@/utils/campaigns/homebrew/homebrew";
import { KIND_NAME } from "@/utils/campaigns/homebrew/newEntry";
import { useCatalogEntries, useOrdemCatalog } from "@/hooks/characters/queries";
import { describeError } from "@/api/describeError";
import { plural } from "@/utils/format";
import { findTerm, searchBy, searchTerms, snippetOf, type Piece } from "@/utils/search";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { CatalogFilters, type FilterGroup } from "./components/CatalogFilters";
import { EntryLine } from "./components/EntryLine";
import { KindPicker } from "./components/KindPicker";
import { HomebrewBrowser } from "./components/HomebrewBrowser";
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
import { HomebrewMark, Reading } from "./components/Reading";
import {
  bySource,
  firstHomebrewKind,
  homebrewKinds,
  readSource,
  scopeSuffix,
} from "@/utils/catalog/source";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { plainText } from "@/utils/richDoc";
import styles from "@/styles/catalog.module.scss";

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

function costName(cost: CostChoice | null) {
  if (cost?.kind === "none") {
    return "Sem custo";
  }
  return cost?.kind === "max" ? `Até ${cost.max} PE` : null;
}

function chosenLabels(facets: readonly CatalogFacet[], selection: Selection) {
  return facets.flatMap((facet) => (selection[facet.key] ?? []).map(facet.labelOf));
}

function Snippet({ pieces }: { pieces: Piece[] }) {
  return (
    <span className={styles.catalogSnippet}>
      {pieces.map((piece, index) =>
        piece.hit ? <mark key={index}>{piece.text}</mark> : piece.text,
      )}
    </span>
  );
}

function useCatalogBrowse(kind: KindSpec, entries: CatalogEntry[], catalog: OrdemCatalog) {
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
  const facets = useMemo(() => kind.facets?.(catalog) ?? [], [kind, catalog]);
  const known = useMemo(
    () => Object.fromEntries(facets.map((facet) => [facet.key, facetValues(ofKind, facet)])),
    [facets, ofKind],
  );
  const [query, setQueryText] = useState(() => params.get(SEARCH) ?? "");
  const textsOf = (entry: CatalogEntry) => (kind.texts?.(entry, catalog) ?? []).map(plainText);
  const selection = readSelection(params, known);
  const cost = kind.cost ? parseCostChoice(params.get(COST)) : null;
  const found = searchBy(ofKind, query, [(entry) => entry.name, textsOf]).filter(
    (entry) => !cost || matchesCost(costOf(entry, catalog), cost),
  );
  const visible = found.filter((entry) => passesFacets(entry, facets, selection));
  const groups: FilterGroup[] = facets.map((facet) => {
    const counts = optionCounts(found, facets, selection, facet);
    return {
      facet,
      options: (known[facet.key] ?? []).map((value) => ({
        value,
        label: facet.labelOf(value),
        count: counts.get(value) ?? 0,
      })),
    };
  });
  const costLabel = costName(cost);
  const chosen = [...chosenLabels(facets, selection), ...(costLabel ? [costLabel] : [])];
  const terms = searchTerms(query);
  const update = (next: URLSearchParams) => setParams(next, { replace: true, flushSync: true });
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
    snippetFor: (entry: CatalogEntry) => {
      const missing = terms.filter((term) => findTerm(entry.name, term) < 0);
      return missing.length > 0 ? snippetOf(textsOf(entry), missing) : null;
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
  slug: string | undefined;
  entries: CatalogEntry[];
  catalog: OrdemCatalog;
  campaign: Campaign | null;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

function CatalogBrowser({ kind, slug, entries, catalog, campaign, homebrew }: CatalogBrowserProps) {
  const browse = useCatalogBrowse(kind, entries, catalog);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasFilters = browse.groups.length > 0 || browse.cost !== null;
  const selected = slug ? browse.ofKind.find((entry) => entry.slug === slug) : browse.visible[0];
  const countLine = [
    plural(browse.visible.length, kind.singular.toLowerCase(), kind.label.toLowerCase()),
    ...browse.chosen,
  ].join(" · ");
  const filters = (
    <CatalogFilters
      groups={browse.groups}
      selection={browse.selection}
      cost={browse.cost}
      active={browse.activeFilters > 0}
      onToggle={browse.toggle}
      onCost={browse.setCost}
      onClear={browse.clearFilters}
    />
  );

  const results = (
    <div className={styles.catalogResults}>
      <div className={styles.catalogResultsHead}>
        <div className={styles.catalogSearchRow}>
          <SearchField
            className={styles.catalogSearch}
            label={`Procurar em ${kind.label.toLowerCase()}`}
            placeholder="Nome ou o que faz…"
            value={browse.query}
            onChange={browse.setQuery}
          />
          {hasFilters && (
            <Button
              tone="outline"
              className={styles.catalogFiltersButton}
              onClick={() => setFiltersOpen(true)}
            >
              <IconAdjustmentsHorizontal aria-hidden="true" />
              {browse.activeFilters > 0 ? `Filtros · ${browse.activeFilters}` : "Filtros"}
            </Button>
          )}
        </div>
        {homebrew.listKind && (
          <Button
            tone="outline"
            className={styles.catalogCreate}
            disabled={homebrew.creating}
            onClick={() => homebrew.listKind && homebrew.create(homebrew.listKind)}
          >
            <IconPlus aria-hidden="true" />
            Criar homebrew
          </Button>
        )}
        <p className={styles.catalogResultCount} aria-live="polite">
          {countLine}
        </p>
      </div>
      {browse.visible.length > 0 ? (
        <IndexList
          label={kind.label}
          items={browse.visible}
          getKey={(entry) => entry.slug}
          getName={(entry) => entry.name}
          getDetail={(entry) => {
            const snippet = browse.snippetFor(entry);
            return (
              <>
                {entry.campaignId && <HomebrewMark campaignName={campaign?.name} />}
                <EntryLine
                  line={kind.line?.(entry, catalog) ?? { element: null, parts: [] }}
                  className={styles.catalogResultLine}
                />
                {snippet && <Snippet pieces={snippet} />}
              </>
            );
          }}
          getHref={(entry) => `/catalogo/${kind.path}/${entry.slug}${browse.suffix}`}
          selectedKey={selected?.slug ?? null}
        />
      ) : (
        <div className={styles.catalogNothing}>
          <p>{browse.activeFilters > 0 ? "Nada com esses filtros." : "Nada com essa busca."}</p>
          <TextButton onClick={browse.clearAll}>
            <IconX aria-hidden="true" />
            Limpar
          </TextButton>
        </div>
      )}
    </div>
  );

  return (
    <div className={styles.catalogFrame}>
      <div className={styles.catalogBrowse} data-filters={hasFilters || undefined}>
        {hasFilters && <div className={styles.catalogFilterColumn}>{filters}</div>}
        <SplitView
          open={Boolean(slug)}
          back={{ to: `/catalogo/${kind.path}${browse.suffix}`, label: kind.label }}
          list={results}
          detail={
            selected ? (
              <Reading
                key={selected.slug}
                entry={selected}
                kind={kind}
                catalog={catalog}
                entries={entries}
                campaignName={campaign?.name}
                actions={homebrew.readingActions(selected)}
              />
            ) : (
              slug && <Notice>Nada com esse nome nesta parte do catálogo.</Notice>
            )
          }
        />
      </div>
      {hasFilters && (
        <Dialog open={filtersOpen} onOpenChange={setFiltersOpen} title="Filtros" side>
          {filters}
          <DialogActions>
            <Button tone="ink" onClick={() => setFiltersOpen(false)}>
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
  const source = scope ? readSource(params) : "tudo";
  const suffix = scopeSuffix(params);
  const shown = entries.data && bySource(entries.data, source);
  const homebrewOnly = source === "homebrew";
  const homebrew = useCatalogHomebrew(scope, kind);
  const homebrewKind = homebrewKindOf(kind.kind);

  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;

  if ((!kindPath || !homebrewKind) && homebrewOnly && entries.data) {
    return <Navigate replace to={`/catalogo/${firstHomebrewKind(entries.data).path}${suffix}`} />;
  }

  const kindPicker = (
    <KindPicker
      kind={kind}
      kinds={homebrewOnly ? homebrewKinds() : kindsFor(Boolean(scope))}
      entries={shown}
      suffix={suffix}
    />
  );

  return (
    <>
      <PageHeader
        title={homebrewOnly ? "Homebrew" : "Catálogo"}
        hint={homebrewOnly ? scope?.name : undefined}
        actions={
          homebrewOnly &&
          homebrew.listKind && (
            <Button
              tone="ink"
              disabled={homebrew.creating}
              onClick={() => homebrew.listKind && homebrew.create(homebrew.listKind)}
            >
              <IconPlus aria-hidden="true" />
              Criar {KIND_NAME[homebrew.listKind]}
            </Button>
          )
        }
      >
        {!homebrewOnly && kindPicker}
      </PageHeader>
      {homebrewOnly && <div className={styles.homebrewTabs}>{kindPicker}</div>}
      {entries.isPending && <Notice tone="status">Abrindo o catálogo…</Notice>}
      {entries.isError && (
        <Notice tone="alert" onRetry={() => void entries.refetch()}>
          {describeError(entries.error)}
        </Notice>
      )}
      {homebrew.createError && <Notice tone="alert">{homebrew.createError}</Notice>}
      {shown && (
        <AssetScope campaignId={scope?.id ?? null}>
          {homebrewOnly && scope && homebrewKind ? (
            <HomebrewBrowser
              kind={kind}
              homebrewKind={homebrewKind}
              slug={slug}
              entries={entries.data ?? []}
              catalog={catalog}
              campaign={scope}
              suffix={suffix}
              homebrew={homebrew}
            />
          ) : (
            <CatalogBrowser
              key={kind.kind}
              kind={kind}
              slug={slug}
              entries={shown}
              catalog={catalog}
              campaign={scope}
              homebrew={homebrew}
            />
          )}
        </AssetScope>
      )}
      {homebrew.dialogs}
    </>
  );
}
