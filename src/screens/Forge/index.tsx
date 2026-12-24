import { useState } from "react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { forgePath } from "@/api/forge";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { DOCUMENT_FACETS, DOCUMENT_ORDERS, kindLabel, sortDocuments } from "@/utils/forge/files";
import { searchBy } from "@/utils/search";
import type { ForgeDocument } from "@/types/forge";
import { ForgeBoard } from "./components/ForgeBoard";
import { ForgeCreateMenu } from "./components/ForgeCreateMenu";
import { ForgeManagerSection, useForgeManager } from "./components/ForgePanel";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import { FORGE_PAGE } from "@/components/forgeClasses";
import { BrowseHeader } from "@/components/BrowseParts";

function useDocumentBrowse(all: readonly ForgeDocument[], query: string) {
  const found = searchBy(all, query, ["title", (document) => kindLabel(document.kind)]);
  const filters = useBrowseFilters({
    all,
    found,
    facets: DOCUMENT_FACETS,
    orders: DOCUMENT_ORDERS,
    defaultOrder: "recentes",
  });
  return { filters, shown: sortDocuments(filters.visible, filters.order) };
}

function MasterForge({ campaignId }: { campaignId: string }) {
  const manager = useForgeManager(forgePath({ campaignId }));
  const [query, setQuery] = useState("");
  const { filters, shown } = useDocumentBrowse(manager.documents, query);

  return (
    <>
      <PageHeader title="Forja">
        <BrowseHeader>
          <ForgeCreateMenu
            campaignId={campaignId}
            onFiles={(files) => void manager.upload.send(files, { shared: false })}
          />
          <BrowseTools>
            <ForgeTabs campaignId={campaignId} current="documentos" />
            {manager.documents.length > 0 && (
              <div className="flex gap-2 min-w-0 [&>:first-child]:flex-1" data-browse-search="">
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
        </BrowseHeader>
      </PageHeader>
      <div data-forge-page="" className={FORGE_PAGE}>
        <ForgeManagerSection manager={manager}>
          <ForgeBoard manager={manager} visible={shown} />
        </ForgeManagerSection>
      </div>
    </>
  );
}

export function ForgePage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;
  return <MasterForge campaignId={campaign.id} />;
}
