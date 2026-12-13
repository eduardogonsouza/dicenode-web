import { useState } from "react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { ResultLine } from "@/components/ResultLine";
import { Link } from "react-router";
import { IconPhotoUp, IconSearchOff } from "@tabler/icons-react";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { ForgeTemplateGrid } from "./components/ForgeTemplateGrid";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { FORGE_TEMPLATES } from "@/utils/forge/catalog";
import {
  TEMPLATE_FACETS,
  TEMPLATE_ORDERS,
  categoryLabel,
  forgeEditorPath,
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

export function ForgeTemplatesPage() {
  const { campaign, fallback } = useCampaignRoute();
  const [query, setQuery] = useState("");
  const { filters, shown } = useTemplateBrowse(query);
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  return (
    <>
      <PageHeader title="Forja">
        <BrowseTools>
          <ForgeTabs campaignId={campaign.id} current="modelos" />
          <div className={`${browse.browseSearch} ${browse.browseSearchEnd}`} data-browse-search="">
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
      <ResultLine
        count={shown.length}
        noun={["modelo", "modelos"]}
        chosen={filters.chosen}
        onRemove={filters.toggle}
      />
      <div className={styles.forgeTemplatesStart}>
        <p>
          Escolha um modelo para abrir no editor. Textos, fotos e formas são camadas separadas: tudo
          pode ser trocado.
        </p>
        <Link
          to={forgeEditorPath(campaign.id, { image: true })}
          className={buttonClass("secondary")}
        >
          <IconPhotoUp aria-hidden="true" />
          Começar com uma imagem minha
        </Link>
      </div>
      <div className={styles.forgePage}>
        {shown.length > 0 ? (
          <ForgeTemplateGrid templates={shown} campaignId={campaign.id} />
        ) : (
          <EmptyState bare icon={IconSearchOff} title="Nenhum modelo encontrado">
            Tente outra palavra ou tire os filtros.
          </EmptyState>
        )}
      </div>
    </>
  );
}
