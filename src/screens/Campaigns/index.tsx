import { IconFolderPlus, IconId, IconPlus, IconSearchOff } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { BrowseCards } from "@/components/BrowseCard";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseSearch, BrowseTools } from "@/components/BrowseTools";
import { Button, buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { FilterPopover } from "@/components/FilterPopover";
import { Notice } from "@/components/Notice";
import { PageHeader, ShellTitle } from "@/components/PageHeader";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { describeError } from "@/api/describeError";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useBrowseView } from "@/hooks/useBrowseView";
import { useAudiences } from "@/utils/shell/playStyle";
import { searchBy } from "@/utils/search";
import {
  CAMPAIGN_ORDERS,
  campaignFacets,
  latestCampaign,
  ROLE_FACET,
  sortCampaigns,
} from "@/utils/campaigns/campaignBrowse";
import { CampaignCard } from "./components/CampaignCard";
import { LatestCampaign } from "./components/LatestCampaign";
import { NewCampaignCard } from "./components/NewCampaignCard";
import { plural } from "@/utils/format";

const PLACEHOLDERS = [0, 1, 2];
const TITLE = "Campanhas";
const ROLES = [
  { value: "all", label: "Todas" },
  { value: "master", label: "Mestro" },
  { value: "player", label: "Jogo" },
] as const;

export function CampaignsPage() {
  const campaigns = useCampaigns();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [view, setView] = useBrowseView("campaigns", "grid");
  const all = campaigns.data ?? [];
  const filters = useBrowseFilters({
    all,
    found: searchBy(all, query, ["name", (campaign) => campaign.description ?? ""]),
    facets: campaignFacets,
    orders: CAMPAIGN_ORDERS,
    defaultOrder: "mexida",
  });
  const filtering = query.trim() !== "" || filters.active > 0;
  const latest = filtering ? null : latestCampaign(all);
  const shown = sortCampaigns(filters.visible, filters.order).filter(({ id }) => id !== latest?.id);
  const [role] = filters.selection[ROLE_FACET] ?? [];
  const clear = () => {
    setQuery("");
    filters.clear();
  };
  const empty = campaigns.isSuccess && all.length === 0;
  const audiences = useAudiences();
  const playsOnly = audiences.has("play") && !audiences.has("master");

  return (
    <ShellTitle value={all.length > 0 ? TITLE : null}>
      {latest && <LatestCampaign campaign={latest} />}
      <PageHeader title={TITLE}>
        {!empty && (
          <BrowseTools>
            {(all.length > 1 || filtering) && (
              <>
                <BrowseSearch>
                  <SearchField
                    tone="desk"
                    label="Procurar nas campanhas"
                    placeholder="Buscar campanha"
                    value={query}
                    onChange={setQuery}
                  />
                  <FilterPopover active={0} results={shown.length} value={view} onChange={setView}>
                    <BrowseFilters
                      groups={filters.groups.filter(({ key }) => key !== ROLE_FACET)}
                      selection={{}}
                      order={filters.order}
                      orders={CAMPAIGN_ORDERS}
                      onOrder={filters.setOrder}
                      onToggle={filters.toggle}
                      onClear={filters.clear}
                    />
                  </FilterPopover>
                </BrowseSearch>
                <div className="max-md:basis-full max-md:*:w-full max-md:[&_button]:flex-1">
                  <Choice
                    label="Papel"
                    value={role ?? "all"}
                    options={ROLES}
                    onChange={(next) => filters.choose(ROLE_FACET, next === "all" ? null : next)}
                  />
                </div>
              </>
            )}
            <Button
              tone="primary"
              className="ml-auto"
              onClick={() => setCreating(true)}
              disabled={creating}
            >
              <IconPlus aria-hidden="true" />
              Criar campanha
            </Button>
          </BrowseTools>
        )}
      </PageHeader>
      <div className="grid gap-5">
        {campaigns.isError && (
          <Notice tone="alert" onRetry={() => void campaigns.refetch()}>
            {describeError(campaigns.error)}
          </Notice>
        )}
        {filtering && (
          <p className="sr-only" role="status">
            {plural(shown.length, "campanha", "campanhas")}
          </p>
        )}
        {empty && !creating && (
          <EmptyState
            icon={IconFolderPlus}
            title="Nenhuma campanha ainda"
            actions={
              <>
                {playsOnly && (
                  <Link to="/fichas/nova" className={buttonClass("primary")}>
                    <IconId aria-hidden="true" />
                    Criar meu agente
                  </Link>
                )}
                <Button tone="secondary" onClick={() => setCreating(true)}>
                  <IconPlus aria-hidden="true" />
                  Criar campanha
                </Button>
              </>
            }
          >
            {playsOnly
              ? "Para entrar numa campanha, peça ao mestre o link de convite. Enquanto isso, você já pode criar o seu agente."
              : "Uma campanha guarda a mesa, o grupo e o que você prepara para ela. Para jogar na campanha de outra pessoa, peça o link de convite ao mestre."}
          </EmptyState>
        )}
        {campaigns.isSuccess && filtering && shown.length === 0 && !creating && (
          <EmptyState
            icon={IconSearchOff}
            title={
              query.trim()
                ? `Nenhuma campanha com “${query.trim()}”`
                : "Nenhuma campanha nesse papel"
            }
            actions={<Button onClick={clear}>Ver todas</Button>}
          >
            Confira a escrita ou veja todas de novo.
          </EmptyState>
        )}
        {(creating || campaigns.isPending || shown.length > 0) && (
          <BrowseCards view={view} wide>
            {creating && <NewCampaignCard onDone={() => setCreating(false)} />}
            {campaigns.isPending &&
              PLACEHOLDERS.map((slot) => (
                <li key={slot} className="aspect-video rounded-lg bg-raised" aria-hidden="true" />
              ))}
            {shown.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} view={view} />
            ))}
          </BrowseCards>
        )}
      </div>
    </ShellTitle>
  );
}
