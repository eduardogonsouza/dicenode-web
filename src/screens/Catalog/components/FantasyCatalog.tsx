import { IconArrowLeft, IconX } from "@tabler/icons-react";
import { Link, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { buttonClass } from "@/components/Button";
import { EntryLine } from "@/components/EntryLine";
import { BringMonster } from "./BringMonster";
import { FantasyReading } from "./FantasyReading";
import { FilterPopover } from "@/components/FilterPopover";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { ReadingArticle } from "./ReadingArticle";
import { SearchField } from "@/components/SearchField";
import { TextButton } from "@/components/TextButton";
import { useCatalogBrowse } from "@/hooks/catalog/useCatalogBrowse";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { useFantasyBook } from "@/hooks/catalog/useFantasyBook";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import {
  FANTASY_GROUPS,
  FANTASY_KINDS,
  fantasyKindOf,
  originalName,
} from "@/utils/catalog/fantasyKinds";
import { scopeSuffix } from "@/utils/catalog/source";
import { plural } from "@/utils/format";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";
import { searchBy } from "@/utils/search";
import { CatalogFilters } from "./CatalogFilters";
import { CatalogKinds } from "./CatalogKinds";
import { EntryIndex } from "./EntryIndex";
import { Snippet } from "./Snippet";

type FantasySpec = (typeof FANTASY_KINDS)[number];

const NO_LINE = { element: null, parts: [] };

interface FantasyBrowserProps {
  kind: FantasySpec;
  slug: string | undefined;
  entries: CatalogEntry[];
  campaign: Campaign | null;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

function FantasyBrowser({ kind, slug, entries, campaign, homebrew }: FantasyBrowserProps) {
  const [params] = useSearchParams();
  const browse = useCatalogBrowse(kind, entries, EMPTY_CATALOG, "");
  const searching = Boolean(browse.query.trim());
  const matches = searching
    ? searchBy(browse.ofKind, browse.query, [
        (entry) => entry.name,
        originalName,
        (entry) => kind.line?.(entry, EMPTY_CATALOG).parts ?? [],
        (entry) => kind.texts?.(entry, EMPTY_CATALOG) ?? [],
      ])
    : browse.visible;
  const selected = slug ? browse.ofKind.find((entry) => entry.slug === slug) : matches[0];
  const lineOf = (entry: CatalogEntry) => kind.line?.(entry, EMPTY_CATALOG) ?? NO_LINE;
  const clear = searching
    ? { empty: `Nada com “${browse.query.trim()}”.`, label: "Limpar busca", run: browse.clearAll }
    : { empty: "Nada com esses filtros.", label: "Tirar filtros", run: browse.clearFilters };
  return (
    <div className="min-w-0">
      <div role="search" className="flex items-stretch gap-2 mb-3.5 [--control-height:48px]">
        <SearchField
          icon
          tone="desk"
          className="flex-1 min-w-0 [&_input]:h-12 [&_input]:pl-11 [&_input]:text-[length:var(--text-control)] [&>svg]:left-3.5 [&>svg]:size-5"
          label={`Pesquisar em ${kind.label}`}
          placeholder={`Buscar em ${kind.label.toLowerCase()}…`}
          value={browse.query}
          onChange={browse.setQuery}
        />
        {!searching && browse.groups.length > 0 && (
          <FilterPopover active={browse.activeFilters} results={browse.visible.length}>
            <CatalogFilters
              groups={browse.groups}
              selection={browse.selection}
              cost={null}
              unit=""
              active={browse.activeFilters > 0}
              onToggle={browse.toggle}
              onCost={browse.setCost}
              onClear={browse.clearFilters}
            />
          </FilterPopover>
        )}
      </div>
      <div
        className="grid grid-cols-1 items-start gap-3.5 md:gap-4 md:grid-cols-[170px_230px_minmax(0,1fr)] min-[1081px]:grid-cols-[200px_280px_minmax(0,1fr)]"
        data-reading={slug ? "" : undefined}
      >
        <div className="contents max-md:in-data-reading:hidden">
          <CatalogKinds
            kinds={FANTASY_KINDS}
            groups={FANTASY_GROUPS}
            entries={entries}
            current={kind}
            suffix={scopeSuffix(params)}
          />
        </div>
        <div className="min-w-0 max-md:in-data-reading:hidden">
          <p className="sr-only" aria-live="polite">
            {plural(matches.length, kind.singular.toLowerCase(), kind.label.toLowerCase())}
          </p>
          {matches.length > 0 ? (
            <EntryIndex
              label={searching ? "Resultados" : kind.label}
              entries={matches}
              ritualOf={() => null}
              detailOf={(entry) => {
                const snippet = searching && browse.snippetFor(entry, kind);
                return (
                  <>
                    <EntryLine
                      line={lineOf(entry)}
                      className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted text-balance"
                    />
                    {snippet && <Snippet pieces={snippet} />}
                  </>
                );
              }}
              hrefOf={(entry) => `/catalogo/${kind.path}/${entry.slug}${browse.suffix}`}
              selectedId={selected?.id ?? null}
            />
          ) : (
            <div className="grid justify-items-start gap-2 px-3 py-2.5 [&_p]:m-0 [&_p]:[font:600_var(--text-lg)/1.35_var(--font-sans)]">
              <p>{clear.empty}</p>
              <TextButton onClick={clear.run}>
                <IconX aria-hidden="true" />
                {clear.label}
              </TextButton>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3.5 min-w-0 md:[&>article]:min-h-85 md:sticky md:top-6 md:max-h-[calc(100dvh-48px)] md:overflow-y-auto max-md:not-in-data-reading:hidden [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]">
          <Link
            to={`/catalogo/${kind.path}${browse.suffix}`}
            className={buttonClass("secondary", "justify-self-start md:hidden")}
          >
            <IconArrowLeft aria-hidden="true" />
            {searching ? "Resultados" : kind.label}
          </Link>
          {selected ? (
            <ReadingArticle
              key={selected.id}
              name={selected.name}
              category={kind.singular}
              line={<EntryLine line={lineOf(selected)} />}
              mark={
                selected.kind === "monster" && <BringMonster entry={selected} campaign={campaign} />
              }
              actions={homebrew.readingActions(selected)}
              source={`${selected.source} · em inglês, ${originalName(selected)}`}
            >
              <FantasyReading entry={selected} />
            </ReadingArticle>
          ) : (
            slug && <Notice>Nada com esse nome nesta parte do catálogo.</Notice>
          )}
        </div>
      </div>
    </div>
  );
}

export function FantasyCatalog({ campaign }: { campaign: Campaign | null }) {
  const { kindPath, slug } = useParams();
  const kind = fantasyKindOf(kindPath);
  const book = useFantasyBook(kind.kind);
  const homebrew = useCatalogHomebrew(campaign, kind.kind);
  return (
    <>
      <PageTitle title="Catálogo" />
      <h1 className="sr-only">Catálogo</h1>
      {book.isPending && <Notice tone="status">Abrindo o catálogo…</Notice>}
      {book.isError && (
        <Notice tone="alert" onRetry={() => void book.refetch()}>
          {describeError(book.error)}
        </Notice>
      )}
      {homebrew.createError && <Notice tone="alert">{homebrew.createError}</Notice>}
      {book.data && (
        <FantasyBrowser
          key={kind.kind}
          kind={kind}
          slug={slug}
          entries={book.data}
          campaign={campaign}
          homebrew={homebrew}
        />
      )}
      {homebrew.dialogs}
    </>
  );
}
