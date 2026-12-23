import { IconPlus } from "@tabler/icons-react";
import { Navigate, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { KindPicker } from "@/components/KindPicker";
import { LoadingBlocks } from "@/components/LoadingBlocks";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { useCatalogEntries, useOrdemCatalog } from "@/hooks/characters/queries";
import { homebrewKindOf } from "@/utils/campaigns/homebrew/homebrew";
import { KIND_NAME } from "@/utils/campaigns/homebrew/newEntry";
import { kindOf } from "@/utils/catalog/kinds";
import {
  firstHomebrewKind,
  HOMEBREW_ROOT,
  homebrewKinds,
  scopeSuffix,
} from "@/utils/catalog/source";
import { HomebrewBrowser } from "./components/HomebrewBrowser";

const HOMEBREW_TABS =
  "flex flex-wrap items-start justify-between gap-[var(--space-3)] m-[-8px_0_20px] max-[1025px]:flex-col max-[1025px]:items-stretch max-[1025px]:gap-2.5";

const HOMEBREW_PICKER = "flex flex-col gap-[var(--space-4)] min-w-0";

export function HomebrewPage() {
  const { kindPath, slug } = useParams();
  const [params] = useSearchParams();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const entries = useCatalogEntries(scope?.id ?? null);
  const { catalog } = useOrdemCatalog(scope?.id ?? null);
  const kind = kindOf(kindPath, true);
  const homebrewKind = homebrewKindOf(kind.kind);
  const homebrew = useCatalogHomebrew(scope, kind);
  const suffix = scopeSuffix(params);

  if (scopePending) return <LoadingBlocks label="Abrindo a campanha…" />;
  if (!scope) return <Navigate replace to="/catalogo" />;

  if ((!kindPath || !homebrewKind) && entries.data) {
    return (
      <Navigate replace to={`${HOMEBREW_ROOT}/${firstHomebrewKind(entries.data).path}${suffix}`} />
    );
  }

  return (
    <>
      <PageHeader title="Homebrew" />
      <div className={HOMEBREW_TABS}>
        <div className={HOMEBREW_PICKER}>
          <KindPicker
            kind={kind}
            kinds={homebrewKinds()}
            entries={entries.data?.filter((entry) => entry.campaignId !== null)}
            root={HOMEBREW_ROOT}
            suffix={suffix}
          />
        </div>
        {homebrew.listKind &&
          (entries.data?.some((entry) => entry.campaignId !== null && entry.kind === kind.kind) ??
            false) && (
            <Button
              tone="primary"
              disabled={homebrew.creating}
              onClick={() => homebrew.listKind && homebrew.create(homebrew.listKind)}
            >
              <IconPlus aria-hidden="true" />
              Criar {KIND_NAME[homebrew.listKind]}
            </Button>
          )}
      </div>
      {entries.isPending && <LoadingBlocks label="Abrindo o homebrew…" />}
      {entries.isError && (
        <Notice tone="alert" onRetry={() => void entries.refetch()}>
          {describeError(entries.error)}
        </Notice>
      )}
      {homebrew.createError && <Notice tone="alert">{homebrew.createError}</Notice>}
      {entries.data && homebrewKind && (
        <AssetScope campaignId={scope.id}>
          <HomebrewBrowser
            kind={kind}
            homebrewKind={homebrewKind}
            slug={slug}
            entries={entries.data}
            catalog={catalog}
            campaign={scope}
            suffix={suffix}
            homebrew={homebrew}
          />
        </AssetScope>
      )}
      {homebrew.dialogs}
    </>
  );
}
