import { useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { SystemWithout } from "@/components/SystemWithout";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useCatalogBook } from "@/hooks/catalog/useCatalogBook";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import type { Campaign } from "@/types/campaigns";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import type { KindSpec } from "@/utils/catalog/kinds";
import { scopeSuffix, SYSTEM_PARAM } from "@/utils/catalog/source";
import { CATALOGS, shownKinds } from "@/utils/catalog/systems";
import { DEFAULT_SYSTEM, systemOf, type SystemSlug } from "@/utils/systems/systems";
import { CatalogBrowser } from "./components/CatalogBrowser";
import { NothingCreated, OnlyInCampaign } from "./components/CatalogEmpty";

export function CatalogPage() {
  const [params] = useSearchParams();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const asked = systemOf(scope?.system ?? params.get(SYSTEM_PARAM) ?? DEFAULT_SYSTEM);
  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  if (scope && !asked?.catalogHint) return <SystemWithout campaign={scope} />;
  const system = asked?.catalogHint ? asked.slug : DEFAULT_SYSTEM;
  if (!scope && CATALOGS[system].needsCampaign) return <OnlyInCampaign system={system} />;
  return <SystemCatalog system={system} campaign={scope} />;
}

function SystemCatalog({ system, campaign }: { system: SystemSlug; campaign: Campaign | null }) {
  const { kindPath, slug } = useParams();
  const [params] = useSearchParams();
  const campaignId = campaign?.id ?? null;
  const description = CATALOGS[system];
  const kinds = description.kinds(campaign !== null);
  const asked = kinds.find(({ path }) => path === kindPath);
  const first = kinds[0] as KindSpec;
  const book = useCatalogBook(system, (asked ?? first).kind, campaignId);
  const { catalog } = useOrdemCatalog(campaignId, BREWS[system].inCatalog);
  const shown = shownKinds(description, campaign !== null, book.entries ?? []);
  const kind = asked ?? shown[0] ?? first;
  const homebrew = useCatalogHomebrew(campaign, kind.kind);
  return (
    <>
      <PageTitle title="Catálogo" />
      <h1 className="sr-only">Catálogo</h1>
      {book.isPending && <Notice tone="status">Abrindo o catálogo…</Notice>}
      {book.error && (
        <Notice tone="alert" onRetry={book.retry}>
          {describeError(book.error)}
        </Notice>
      )}
      {homebrew.createError && <Notice tone="alert">{homebrew.createError}</Notice>}
      {book.entries && shown.length === 0 && (
        <NothingCreated title={description.empty} homebrew={homebrew} />
      )}
      {book.entries && shown.length > 0 && (
        <AssetScope campaignId={campaignId}>
          <CatalogBrowser
            key={kind.kind}
            system={system}
            kind={kind}
            kindSuffix={scopeSuffix(params)}
            slug={slug}
            entries={book.entries}
            catalog={catalog}
            campaign={campaign}
            homebrew={homebrew}
          />
        </AssetScope>
      )}
      {homebrew.dialogs}
    </>
  );
}
