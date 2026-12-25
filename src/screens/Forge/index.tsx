import { IconBook2 } from "@tabler/icons-react";
import { useState } from "react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { IconButton } from "@/components/IconButton";
import { BrowseSearch, BrowseTools } from "@/components/BrowseTools";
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
import { ForgeCreateActions } from "./components/ForgeCreateActions";
import { ForgeManagerSection, useForgeManager } from "./components/ForgePanel";
import { ForgeTabs } from "./components/ForgeTabs";
import { PlayerForge } from "./components/PlayerForge";
import { TableLink } from "@/components/TableLink";
import type { Campaign } from "@/types/campaigns";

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

function MasterForge({ campaign }: { campaign: Campaign }) {
  const campaignId = campaign.id;
  const manager = useForgeManager(forgePath({ campaignId }));
  const [query, setQuery] = useState("");
  const { filters, shown } = useDocumentBrowse(manager.documents, query);
  const clearSearch = () => {
    setQuery("");
    filters.clear();
  };

  return (
    <>
      <PageHeader title="Forja">
        <BrowseTools>
          <ForgeTabs campaignId={campaignId} current="documentos" />
          {manager.documents.length > 0 && (
            <BrowseSearch>
              <SearchField
                tone="desk"
                label="Procurar nos documentos"
                placeholder="Carta, foto, jornal…"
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
              {manager.documents.some(({ shared }) => shared) && (
                <IconButton
                  label="Ver como eles"
                  className="size-[max(40px,var(--control-height,0px))] rounded-md"
                  onClick={manager.openShelf}
                >
                  <IconBook2 aria-hidden="true" />
                </IconButton>
              )}
            </BrowseSearch>
          )}
          <ForgeCreateActions
            campaignId={campaignId}
            onFiles={(files) => void manager.upload.send(files, { shared: false })}
          />
        </BrowseTools>
      </PageHeader>
      <div data-forge-page="" className="grid gap-3">
        <ForgeManagerSection
          manager={manager}
          screenAction={() => (
            <div className="grid gap-2">
              <p className="m-0 [font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted">
                Abra a mesa para mostrar na tela
              </p>
              <TableLink campaign={campaign} tone="primary" />
            </div>
          )}
        >
          <ForgeBoard manager={manager} visible={shown} onClear={clearSearch} />
        </ForgeManagerSection>
      </div>
    </>
  );
}

export function ForgePage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <PlayerForge campaign={campaign} />;
  return <MasterForge campaign={campaign} />;
}
