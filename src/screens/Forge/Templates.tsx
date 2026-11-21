import { useState } from "react";
import { BrowseFilters } from "@/components/browse/BrowseFilters";
import { BrowseTools } from "@/components/browse/BrowseTools";
import { FilterPopover } from "@/components/browse/FilterPopover";
import { ResultLine } from "@/components/browse/ResultLine";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { ForgeTemplateGrid } from "@/components/forge/ForgeTemplateGrid";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useCampaignRoute } from "@/screens/Campaign";
import {
  FORGE_TEMPLATES,
  TEMPLATE_FACETS,
  TEMPLATE_ORDERS,
  categoryLabel,
  sortTemplates,
} from "@/utils/forge/templates";
import { searchBy } from "@/utils/search";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import browse from "@/styles/browse.module.scss";
import styles from "@/styles/forge.module.scss";

function useTemplateBrowse(query: string) {
  const found = searchBy(FORGE_TEMPLATES, query, [
    "name",
    (template) => categoryLabel(template.category),
  ]);
  const filters = useBrowseFilters({
    all: FORGE_TEMPLATES,
    found,
    facets: TEMPLATE_FACETS,
    orders: TEMPLATE_ORDERS,
    defaultOrder: "categoria",
  });
  return { filters, shown: sortTemplates(filters.visible, filters.order) };
}

/** The template library the master will pick from to write a new forge document. */
export function ForgeTemplatesPage() {
  const { campaign, fallback } = useCampaignRoute();
  const [query, setQuery] = useState("");
  const { filters, shown } = useTemplateBrowse(query);
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  return (
    <>
      <PageHeader title="Forja">
        <ForgeTabs campaignId={campaign.id} current="modelos" />
        <BrowseTools>
          <div className={browse.browseSearch}>
            <SearchField
              tone="desk"
              label="Procurar nos modelos"
              placeholder="Carta, jornal, celular…"
              value={query}
              onChange={setQuery}
            />
            <FilterPopover active={filters.active} results={shown.length}>
              <BrowseFilters
                groups={filters.groups}
                selection={filters.selection}
                order={filters.order}
                orders={TEMPLATE_ORDERS}
                onOrder={filters.setOrder}
                onToggle={filters.toggle}
                onClear={filters.clear}
              />
            </FilterPopover>
          </div>
        </BrowseTools>
      </PageHeader>
      <div className={styles.forgePage}>
        <ResultLine
          count={shown.length}
          noun={["modelo", "modelos"]}
          chosen={filters.chosen}
          onRemove={filters.toggle}
        />
        {shown.length > 0 ? (
          <ForgeTemplateGrid templates={shown} />
        ) : (
          <EmptyState title="Nenhum modelo encontrado">
            Tente outra palavra ou tire os filtros.
          </EmptyState>
        )}
      </div>
    </>
  );
}
