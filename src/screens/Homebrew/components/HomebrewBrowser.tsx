import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { IndexList } from "@/components/IndexList";
import { Notice } from "@/components/Notice";
import { SplitView } from "@/components/SplitView";
import { HomebrewSheetEditor } from "./HomebrewSheetEditor";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry, HomebrewKind, OrdemCatalog } from "@/types/ordem";
import { EntryLine } from "@/components/EntryLine";
import { HomebrewEmpty } from "./HomebrewEmpty";
import type { KindSpec } from "@/utils/catalog/kinds";
import { Reading } from "@/components/Reading";
import { EDIT_PARAM, HOMEBREW_ROOT } from "@/utils/catalog/source";
import type { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { CATALOG_RESULT_LINE } from "@/components/readingClasses";

const HOMEBREW_FRAME = "flex [flex:1_0_auto] flex-col min-w-0";

interface HomebrewBrowserProps {
  kind: KindSpec;
  homebrewKind: HomebrewKind;
  slug: string | undefined;
  entries: CatalogEntry[];
  catalog: OrdemCatalog;
  campaign: Campaign;
  suffix: string;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

const byName = (left: CatalogEntry, right: CatalogEntry) =>
  left.name.localeCompare(right.name, "pt-BR");

export function HomebrewBrowser({
  kind,
  homebrewKind,
  slug,
  entries,
  catalog,
  campaign,
  suffix,
  homebrew,
}: HomebrewBrowserProps) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const ofKind = useMemo(
    () =>
      entries
        .filter((entry) => entry.kind === kind.kind && entry.campaignId !== null)
        .toSorted(byName),
    [entries, kind],
  );
  const bookEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.kind === kind.kind && entry.campaignId === null)
        .toSorted(byName),
    [entries, kind],
  );
  const selected = slug ? ofKind.find((entry) => entry.slug === slug) : ofKind[0];
  const edit = params.get(EDIT_PARAM);
  const listPath = `${HOMEBREW_ROOT}/${kind.path}${suffix}`;
  const Icon = kind.icon;
  const bookLine = (entry: CatalogEntry) => (
    <EntryLine line={kind.line?.(entry, catalog) ?? { element: null, parts: [] }} />
  );

  if (ofKind.length === 0) {
    return (
      <div className={HOMEBREW_FRAME}>
        <HomebrewEmpty
          kind={homebrewKind}
          icon={Icon}
          master={homebrew.master}
          bookEntries={bookEntries}
          bookLine={bookLine}
          creating={homebrew.creating}
          onCreate={() => homebrew.create(homebrewKind)}
          onPick={(book) => homebrew.create(homebrewKind, book)}
        />
      </div>
    );
  }

  const detail = !selected ? (
    slug && <Notice>Nada com esse nome no homebrew.</Notice>
  ) : homebrew.master && edit ? (
    <HomebrewSheetEditor
      key={selected.id}
      campaignId={campaign.id}
      kind={homebrewKind}
      entry={selected}
      fresh={edit === "novo"}
      bookEntries={bookEntries}
      bookLine={bookLine}
      onDone={() => void navigate(`${HOMEBREW_ROOT}/${kind.path}/${selected.slug}${suffix}`)}
      onDiscarded={() => void navigate(listPath, { replace: true })}
    />
  ) : (
    <Reading
      key={selected.slug}
      entry={selected}
      kind={kind}
      catalog={catalog}
      entries={entries}
      campaignName={campaign.name}
      actions={homebrew.readingActions(selected)}
    />
  );

  return (
    <div className={HOMEBREW_FRAME}>
      <SplitView
        open={Boolean(slug)}
        back={{ to: listPath, label: kind.label }}
        list={
          <IndexList
            cards
            label={kind.label}
            items={ofKind}
            getKey={(entry) => entry.slug}
            getName={(entry) => entry.name}
            getIcon={() => <Icon aria-hidden="true" />}
            getDetail={(entry) => (
              <EntryLine
                line={kind.line?.(entry, catalog) ?? { element: null, parts: [] }}
                className={CATALOG_RESULT_LINE}
              />
            )}
            getHref={(entry) => `${HOMEBREW_ROOT}/${kind.path}/${entry.slug}${suffix}`}
            selectedKey={selected?.slug ?? null}
          />
        }
        detail={detail}
      />
    </div>
  );
}
