import { IconFolderPlus, IconPlus, IconSearchOff } from "@tabler/icons-react";
import { useState } from "react";
import { BrowseCards } from "@/components/BrowseCard";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { FilterPopover } from "@/components/FilterPopover";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { ResultLine } from "@/components/ResultLine";
import { SearchField } from "@/components/SearchField";
import { describeError } from "@/api/describeError";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useBrowseView } from "@/hooks/useBrowseView";
import { searchBy } from "@/utils/search";
import { CAMPAIGN_ORDERS, campaignFacets, sortCampaigns } from "@/utils/campaigns/campaignBrowse";
import { CampaignCard } from "./components/CampaignCard";
import { NewCampaignCard } from "./components/NewCampaignCard";
import browse from "@/styles/browse.module.scss";
import styles from "@/styles/pages.module.scss";

const PLACEHOLDERS = [0, 1, 2];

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
  const shown = sortCampaigns(filters.visible, filters.order);
  const empty = campaigns.isSuccess && all.length === 0;

  return (
    <>
      <PageHeader title="Campanhas">
        <div className={`${browse.browseHeader} max-md:*:basis-full`}>
          {!empty && (
            <Button tone="primary" onClick={() => setCreating(true)} disabled={creating}>
              <IconPlus aria-hidden="true" />
              Criar campanha
            </Button>
          )}
          {all.length > 0 && (
            <BrowseTools>
              <div className={browse.browseSearch} data-browse-search="">
                <SearchField
                  tone="desk"
                  label="Procurar nas campanhas"
                  placeholder="Nome ou descrição…"
                  value={query}
                  onChange={setQuery}
                />
                <FilterPopover
                  active={filters.active}
                  results={shown.length}
                  value={view}
                  onChange={setView}
                >
                  <BrowseFilters
                    groups={filters.groups}
                    selection={filters.selection}
                    order={filters.order}
                    orders={CAMPAIGN_ORDERS}
                    onOrder={filters.setOrder}
                    onToggle={filters.toggle}
                    onClear={filters.clear}
                  />
                </FilterPopover>
              </div>
            </BrowseTools>
          )}
        </div>
      </PageHeader>
      <div className={styles.campaignsPage}>
        {campaigns.isError && (
          <Notice tone="alert" onRetry={() => void campaigns.refetch()}>
            {describeError(campaigns.error)}
          </Notice>
        )}
        {all.length > 0 && (
          <ResultLine
            count={shown.length}
            noun={["campanha", "campanhas"]}
            chosen={filters.chosen}
            onRemove={filters.toggle}
          />
        )}
        {empty && !creating && (
          <EmptyState
            icon={IconFolderPlus}
            title="Nenhuma campanha ainda"
            actions={
              <Button tone="secondary" onClick={() => setCreating(true)}>
                <IconPlus aria-hidden="true" />
                Criar campanha
              </Button>
            }
          >
            Uma campanha guarda a mesa, o grupo e o que você prepara para ela. Os jogadores entram
            por convite.
          </EmptyState>
        )}
        {campaigns.isSuccess && all.length > 0 && shown.length === 0 && !creating && (
          <EmptyState
            icon={IconSearchOff}
            title="Nenhuma campanha com essa busca ou esses filtros"
          />
        )}
        <BrowseCards view={view} wide>
          {creating && <NewCampaignCard onDone={() => setCreating(false)} />}
          {campaigns.isPending &&
            PLACEHOLDERS.map((slot) => (
              <li key={slot} className={styles.campaignsPlaceholder} aria-hidden="true" />
            ))}
          {shown.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} view={view} />
          ))}
        </BrowseCards>
      </div>
    </>
  );
}
