import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { BrewReading } from "@/components/BrewReading";
import { JsonMenu } from "@/components/JsonMenu";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { Reading } from "@/components/Reading";
import { textButtonClass } from "@/components/TextButton";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useCampaignHomebrew } from "@/hooks/campaigns/homebrew/useCampaignHomebrew";
import { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import { brewAt, brewOf } from "@/utils/campaigns/homebrew/brews";
import { kindOf } from "@/utils/catalog/kinds";
import { HOMEBREW_ROOT, scopeSuffix } from "@/utils/catalog/source";
import { writeBrew } from "@/utils/transfer/brewJson";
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
  const { system, entries, catalog, context } = useCampaignHomebrew(scope);
  const brew = scope && brewAt(scope.system, kindPath);
  const homebrew = useCatalogHomebrew(scope, brew?.kind ?? "");
  const listPath = `${HOMEBREW_ROOT}${scopeSuffix(params)}`;

  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  if (!scope) return <Navigate replace to="/catalogo" />;
  if (!system) {
    return (
      <Notice
        tone="alert"
        actions={
          <Link to={`/campanhas/${scope.id}`} className={textButtonClass()}>
            Voltar para a campanha
          </Link>
        }
      >
        Esta campanha é de um sistema que esta versão do site não conhece.
      </Notice>
    );
  }
  if (kindPath && !slug) return <Navigate replace to={listPath} />;

  const own = entries.data?.filter(
    (entry) => entry.campaignId !== null && brewOf(scope.system, entry.kind),
  );
  const selected = own?.find((entry) => entry.slug === slug && entry.kind === brew?.kind);

  const content = () => {
    if (!own || !entries.data) return null;
    if (!slug) {
      return (
        <HomebrewHome
          campaign={scope}
          system={system}
          entries={own}
          context={context}
          homebrew={homebrew}
        />
      );
    }
    if (!selected || !brew) return <Notice>Nada com esse nome no homebrew.</Notice>;
    if (!homebrew.master && !system.inCatalog) {
      return (
        <BrewReading key={selected.id} brew={brew} entry={selected} campaignName={scope.name} />
      );
    }
    if (!homebrew.master) {
      return (
        <Reading
          key={selected.id}
          entry={selected}
          kind={kindOf(kindPath, true)}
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
        campaign={scope}
        brew={brew}
        entry={selected}
        catalog={catalog}
        context={context}
        bookEntries={entries.data
          .filter((entry) => entry.campaignId === null && entry.kind === brew.kind)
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
              target={{ kind: "homebrew", campaignId: scope.id, system: scope.system }}
              taken={own}
              exportItems={own.map((entry) => writeBrew(scope.system, entry, catalog))}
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
