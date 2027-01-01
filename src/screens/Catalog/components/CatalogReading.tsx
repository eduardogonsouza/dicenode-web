import type { ComponentType, ReactNode } from "react";
import { BrewReading } from "@/components/BrewReading";
import { EntryLine } from "@/components/EntryLine";
import { Reading } from "@/components/Reading";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { brewOf } from "@/utils/campaigns/homebrew/brews";
import { originalName } from "@/utils/catalog/fantasyKinds";
import type { KindSpec } from "@/utils/catalog/kinds";
import type { SystemSlug } from "@/utils/systems/systems";
import { BringMonster } from "./BringMonster";
import { FantasyReading } from "./FantasyReading";
import { GiveToSheet } from "./GiveToSheet";
import { ReadingArticle } from "./ReadingArticle";

interface CatalogReadingProps {
  entry: CatalogEntry;
  kind: KindSpec;
  catalog: OrdemCatalog;
  entries: CatalogEntry[];
  campaign: Campaign | null;
  actions?: ReactNode;
}

const withGive = (system: SystemSlug, SystemReading: ComponentType<CatalogReadingProps>) =>
  function GivingReading({ actions, ...props }: CatalogReadingProps) {
    const { entry, campaign } = props;
    return (
      <SystemReading
        {...props}
        actions={
          actions && (
            <>
              <GiveToSheet entry={entry} system={system} campaign={campaign} />
              {actions}
            </>
          )
        }
      />
    );
  };

function OrdemCatalogReading({ campaign, ...props }: CatalogReadingProps) {
  return <Reading {...props} campaignName={campaign?.name} resource={campaign?.resource ?? null} />;
}

const brewReadingOf = (system: SystemSlug) =>
  function BrewCatalogReading({ entry, campaign, actions }: CatalogReadingProps) {
    const brew = brewOf(system, entry.kind);
    return (
      brew && (
        <BrewReading brew={brew} entry={entry} campaignName={campaign?.name} actions={actions} />
      )
    );
  };

const FantasyBrewReading = brewReadingOf("fantasia-5e");

function FantasyCatalogReading(props: CatalogReadingProps) {
  const { entry, kind, catalog, campaign, actions } = props;
  if (entry.campaignId) return <FantasyBrewReading {...props} />;
  const line = kind.line?.(entry, catalog);
  const english = originalName(entry);
  return (
    <ReadingArticle
      name={entry.name}
      category={kind.singular}
      line={line && <EntryLine line={line} />}
      mark={entry.kind === "monster" && <BringMonster entry={entry} campaign={campaign} />}
      actions={actions}
      source={english ? `${entry.source} · em inglês, ${english}` : entry.source}
    >
      <FantasyReading entry={entry} />
    </ReadingArticle>
  );
}

export const CATALOG_READINGS: Record<SystemSlug, ComponentType<CatalogReadingProps>> = {
  "ordem-paranormal": withGive("ordem-paranormal", OrdemCatalogReading),
  "fantasia-5e": withGive("fantasia-5e", FantasyCatalogReading),
  "sobrevivencia-zumbi": withGive("sobrevivencia-zumbi", brewReadingOf("sobrevivencia-zumbi")),
  livre: withGive("livre", brewReadingOf("livre")),
};
