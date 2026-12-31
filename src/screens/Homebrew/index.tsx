import { useMemo } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { JsonMenu } from "@/components/JsonMenu";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { Reading } from "@/components/Reading";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { useCatalogEntries, useOrdemCatalog } from "@/hooks/characters/queries";
import { homebrewKindOf } from "@/utils/campaigns/homebrew/homebrew";
import { kindOf } from "@/utils/catalog/kinds";
import { HOMEBREW_ROOT, scopeSuffix } from "@/utils/catalog/source";
import { writeHomebrew } from "@/utils/transfer/homebrew";
import { SystemWithout } from "@/components/SystemWithout";
import { systemOf } from "@/utils/systems/systems";
import { HomebrewGuide } from "./components/HomebrewGuide";
import { HomebrewHome } from "./components/HomebrewHome";

const byName = (left: { name: string }, right: { name: string }) =>
  left.name.localeCompare(right.name, "pt-BR");

export function HomebrewPage() {
  const navigate = useNavigate();
  const { kindPath, slug } = useParams();
  const [params] = useSearchParams();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const entries = useCatalogEntries(scope?.id ?? null);
  const { catalog } = useOrdemCatalog(scope?.id ?? null);
  const kind = kindOf(kindPath, true);
  const homebrew = useCatalogHomebrew(scope, kind);
  const listPath = `${HOMEBREW_ROOT}${scopeSuffix(params)}`;
  const resource = scope?.resource ?? null;
  const context = useMemo(
    () => ({
      resource,
      classes: catalog.classes.map(({ id, name }) => ({ value: id, label: name })),
    }),
    [catalog, resource],
  );

  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  if (!scope) return <Navigate replace to="/catalogo" />;
  if (!systemOf(scope.system)?.homebrew) {
    return <SystemWithout campaign={scope} part="homebrew" />;
  }
  if (kindPath && !slug) return <Navigate replace to={listPath} />;

  const own = entries.data?.filter(
    (entry) => entry.campaignId !== null && homebrewKindOf(entry.kind),
  );
  const selected = own?.find((entry) => entry.slug === slug && entry.kind === kind.kind);
  const selectedKind = selected && homebrewKindOf(selected.kind);

  const content = () => {
    if (!own || !entries.data) return null;
    if (!slug) {
      return <HomebrewHome campaign={scope} entries={own} context={context} homebrew={homebrew} />;
    }
    if (!selected || !selectedKind) return <Notice>Nada com esse nome no homebrew.</Notice>;
    if (!homebrew.master) {
      return (
        <Reading
          key={selected.id}
          entry={selected}
          kind={kind}
          catalog={catalog}
          entries={entries.data}
          campaignName={scope.name}
          resource={scope.resource}
        />
      );
    }
    return (
      <HomebrewGuide
        key={selected.id}
        campaignId={scope.id}
        kind={selectedKind}
        entry={selected}
        catalog={catalog}
        context={context}
        bookEntries={entries.data
          .filter((entry) => entry.campaignId === null && entry.kind === selectedKind)
          .toSorted(byName)}
        onLeave={() => void navigate(listPath)}
        onRemove={() => homebrew.remove(selected, listPath)}
      />
    );
  };

  return (
    <>
      <PageHeader
        title="Homebrew"
        beside
        actions={
          own &&
          !slug &&
          homebrew.master && (
            <JsonMenu
              importTitle="Importar homebrew"
              target={{ kind: "homebrew", campaignId: scope.id }}
              taken={own}
              exportItems={own.map((entry) => writeHomebrew(entry, catalog))}
              exportTitle={scope.name}
            />
          )
        }
      />
      <div className="min-w-0">
        {entries.isPending && <Notice tone="status">Abrindo o homebrew…</Notice>}
        {entries.isError && (
          <Notice tone="alert" onRetry={() => void entries.refetch()}>
            {describeError(entries.error)}
          </Notice>
        )}
        {homebrew.createError && <Notice tone="alert">{homebrew.createError}</Notice>}
        <AssetScope campaignId={scope.id}>{content()}</AssetScope>
        {homebrew.dialogs}
      </div>
    </>
  );
}
