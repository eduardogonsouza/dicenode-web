import { IconArrowLeft, IconArrowsExchange, IconPlus, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EntryLine } from "@/components/EntryLine";
import { FilterPopover } from "@/components/FilterPopover";
import { Notice } from "@/components/Notice";
import { HomebrewMark } from "@/components/Reading";
import { SearchField } from "@/components/SearchField";
import { SearchPick } from "@/components/SearchPick";
import { TextButton } from "@/components/TextButton";
import { useCatalogBrowse } from "@/hooks/catalog/useCatalogBrowse";
import type { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { campaignUnit } from "@/utils/campaigns/resource";
import { searchableText } from "@/utils/catalog/details";
import { originalName } from "@/utils/catalog/fantasyKinds";
import type { KindSpec } from "@/utils/catalog/kinds";
import { CATALOGS, shownKinds } from "@/utils/catalog/systems";
import { plural } from "@/utils/format";
import { plainText } from "@/utils/richDoc";
import { searchBy } from "@/utils/search";
import type { SystemSlug } from "@/utils/systems/systems";
import { CatalogFilters } from "./CatalogFilters";
import { CatalogKinds } from "./CatalogKinds";
import { CATALOG_READINGS } from "./CatalogReading";
import { Comparison } from "./Comparison";
import { EntryIndex } from "./EntryIndex";
import { Snippet } from "./Snippet";

interface CatalogBrowserProps {
  system: SystemSlug;
  kind: KindSpec;
  kindSuffix: string;
  slug: string | undefined;
  entries: CatalogEntry[];
  catalog: OrdemCatalog;
  campaign: Campaign | null;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

export function CatalogBrowser({
  system: slugOfSystem,
  kind,
  kindSuffix,
  slug,
  entries,
  catalog,
  campaign,
  homebrew,
}: CatalogBrowserProps) {
  const system = CATALOGS[slugOfSystem];
  const CatalogReading = CATALOG_READINGS[slugOfSystem];
  const resource = campaign?.resource ?? null;
  const unit = campaignUnit(resource);
  const browse = useCatalogBrowse(kind, entries, catalog, unit);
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
  const everywhere = searching && !system.oneKindAtATime;
  const categories = shownKinds(system, Boolean(campaign), entries);
  const specOf = (entry: CatalogEntry) =>
    categories.find((spec) => spec.kind === entry.kind) ?? kind;
  const listed = entries.filter((entry) => categories.some((spec) => spec.kind === entry.kind));
  const counted = system.oneKindAtATime
    ? listed.filter((entry) => entry.kind === kind.kind || !system.bookKinds.includes(entry.kind))
    : listed;
  const textsOf = (entry: CatalogEntry) =>
    (specOf(entry).texts?.(entry, catalog) ?? []).map(plainText);
  const found = everywhere
    ? searchBy(listed, browse.query, [
        (entry) => entry.name,
        (entry) => specOf(entry).label,
        textsOf,
        (entry) => searchableText(entry.data),
      ])
    : searchBy(browse.ofKind, browse.query, [
        (entry) => entry.name,
        originalName,
        (entry) => kind.line?.(entry, catalog, unit).parts ?? [],
        textsOf,
      ]);
  const matches = searching ? found : browse.visible;
  const hasFilters = !searching && (browse.groups.length > 0 || browse.activeFilters > 0);
  const selected = searching
    ? (matches.find((entry) => entry.slug === slug && entry.kind === kind.kind) ?? matches[0])
    : slug
      ? browse.ofKind.find((entry) => entry.slug === slug)
      : browse.visible[0];
  const countLine = [
    plural(matches.length, kind.singular.toLowerCase(), kind.label.toLowerCase()),
    ...browse.chosen,
  ].join(" · ");
  const results = (
    <div className="min-w-0 max-md:in-data-reading:hidden">
      <p className="sr-only" aria-live="polite">
        {everywhere
          ? plural(matches.length, "resultado no catálogo", "resultados no catálogo")
          : countLine}
      </p>
      {matches.length > 0 ? (
        <EntryIndex
          label={searching ? "Resultados" : kind.label}
          entries={matches}
          ritualOf={(entry) => (entry.kind === "ritual" ? catalog.findRitual(entry.slug) : null)}
          detailOf={(entry) => {
            const spec = specOf(entry);
            const snippet = searching && browse.snippetFor(entry, spec);
            const line = spec.line?.(entry, catalog, unit) ?? { element: null, parts: [] };
            return (
              <>
                <EntryLine
                  line={everywhere ? { ...line, parts: [spec.singular, ...line.parts] } : line}
                  className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted text-balance"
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
            <p>{system.empty}</p>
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
        keys={[(entry) => entry.name, originalName]}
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
          first={first}
          second={second}
          factsOf={(entry) => system.facts(entry, catalog)}
          readingOf={(entry) => (
            <CatalogReading
              system={slugOfSystem}
              entry={entry}
              kind={kind}
              catalog={catalog}
              entries={entries}
              campaign={campaign}
            />
          )}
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
      <div role="search" className="flex items-stretch gap-2 mb-3.5 [--control-height:48px]">
        <SearchField
          icon
          tone="desk"
          className="flex-1 min-w-0 [&_input]:h-12 [&_input]:pl-11 [&_input]:text-[length:var(--text-control)] [&>svg]:left-3.5 [&>svg]:size-5"
          label={
            system.oneKindAtATime ? `Pesquisar em ${kind.label}` : "Pesquisar em todo o catálogo"
          }
          placeholder={
            system.oneKindAtATime ? `Buscar em ${kind.label.toLowerCase()}…` : system.search
          }
          value={browse.query}
          onChange={browse.setQuery}
        />
        {hasFilters && (
          <FilterPopover active={browse.activeFilters} results={browse.visible.length}>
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
          </FilterPopover>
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
            groups={system.groups}
            entries={everywhere ? matches : counted}
            current={everywhere ? null : kind}
            showsZero={system.showsEmptyKinds}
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
            <CatalogReading
              key={selected.id}
              system={slugOfSystem}
              entry={selected}
              kind={specOf(selected)}
              catalog={catalog}
              entries={entries}
              campaign={campaign}
              actions={
                <>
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
    </div>
  );
}
