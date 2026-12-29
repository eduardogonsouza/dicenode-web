import { useState } from "react";
import { Link } from "react-router";
import { IconPhotoUp, IconSearchOff } from "@tabler/icons-react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseSearch, BrowseTools } from "@/components/BrowseTools";
import { Button, buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { FilterChips } from "@/components/FilterChips";
import { FilterPopover } from "@/components/FilterPopover";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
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
import { ForgeTemplateGrid } from "./components/ForgeTemplateGrid";

const CATEGORY = "categoria";
const ANY_CATEGORY = "todos";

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

  const chosen = filters.selection[CATEGORY] ?? [];
  const categories = (filters.groups.find(({ key }) => key === CATEGORY)?.options ?? []).map(
    ({ value, label }) => ({ value, label }),
  );
  const showAll = () => {
    setQuery("");
    filters.clear();
  };

  return (
    <>
      <PageHeader title="Forja">
        <BrowseTools>
          <ForgeTabs campaignId={campaign.id} current="modelos" />
          <BrowseSearch>
            <SearchField
              tone="desk"
              label="Procurar nos modelos"
              placeholder="O que o grupo vai encontrar?"
              value={query}
              onChange={setQuery}
            />
            <FilterPopover active={0} results={shown.length}>
              <BrowseFilters
                groups={[]}
                selection={{}}
                order={filters.order}
                orders={TEMPLATE_ORDERS}
                onOrder={filters.setOrder}
                onToggle={filters.toggle}
                onClear={filters.clear}
              />
            </FilterPopover>
          </BrowseSearch>
          <Link
            to={forgeEditorPath(campaign.id, { image: true })}
            className={buttonClass("secondary", "ml-auto max-md:px-3")}
          >
            <IconPhotoUp aria-hidden="true" />
            Começar de uma imagem
          </Link>
        </BrowseTools>
      </PageHeader>
      <div data-forge-page="" className="grid grid-cols-1 gap-5">
        <FilterChips
          label="Categorias"
          value={chosen[0] ?? ANY_CATEGORY}
          options={[{ value: ANY_CATEGORY, label: "Todos" }, ...categories]}
          onChange={(value) => filters.choose(CATEGORY, value === ANY_CATEGORY ? null : value)}
        />
        {shown.length > 0 ? (
          <ForgeTemplateGrid templates={shown} campaignId={campaign.id} />
        ) : (
          <EmptyState
            bare
            icon={IconSearchOff}
            title="Nenhum modelo encontrado"
            actions={<Button onClick={showAll}>Ver todos os modelos</Button>}
          >
            Tente outra palavra, como “carta”, ou comece de uma imagem sua.
          </EmptyState>
        )}
      </div>
    </>
  );
}
