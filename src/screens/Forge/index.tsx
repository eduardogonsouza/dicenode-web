import { useState } from "react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { ForgeManager } from "./components/ForgePanel";
import { forgePath } from "@/api/forge";
import { useForge } from "@/hooks/forge/queries";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { DOCUMENT_FACETS, DOCUMENT_ORDERS, kindLabel, sortDocuments } from "@/utils/forge/files";
import { searchBy } from "@/utils/search";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import browse from "@/styles/browse.module.scss";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/forge.module.scss";

function useDocumentBrowse(path: string | null, query: string) {
  const all = useForge(path).data?.documents ?? [];
  const found = searchBy(all, query, ["title", (document) => kindLabel(document.kind)]);
  const filters = useBrowseFilters({
    all,
    found,
    facets: DOCUMENT_FACETS,
    orders: DOCUMENT_ORDERS,
    defaultOrder: "recentes",
  });
  return { total: all.length, filters, shown: sortDocuments(filters.visible, filters.order) };
}

export function ForgePage() {
  const { campaign, fallback } = useCampaignRoute();
  const path = campaign ? forgePath({ campaignId: campaign.id }) : null;
  const [query, setQuery] = useState("");
  const { total, filters, shown } = useDocumentBrowse(path, query);
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  return (
    <>
      <PageHeader title="Forja">
        <BrowseTools>
          <ForgeTabs campaignId={campaign.id} current="documentos" />
          {total > 0 && (
            <div
              className={`${browse.browseSearch} ${browse.browseSearchEnd}`}
              data-browse-search=""
            >
              <SearchField
                tone="desk"
                label="Procurar nos documentos"
                placeholder="Mapa, carta, pista…"
                value={query}
                onChange={setQuery}
              />
              <FilterPopover active={filters.active} results={shown.length}>
                <BrowseFilters
                  groups={filters.groups}
                  selection={filters.selection}
                  order={filters.order}
                  orders={DOCUMENT_ORDERS}
                  onOrder={filters.setOrder}
                  onToggle={filters.toggle}
                  onClear={filters.clear}
                />
              </FilterPopover>
            </div>
          )}
        </BrowseTools>
      </PageHeader>
      <div className={`${sheet.sheetPaper} max-md:p-5 ${styles.forgePage}`}>
        <ForgeManager path={forgePath({ campaignId: campaign.id })} visible={shown} />
      </div>
    </>
  );
}
