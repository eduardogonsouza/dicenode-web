import { useState } from "react";
import { Link } from "react-router";
import { IconPhotoUp, IconSearchOff } from "@tabler/icons-react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { Button, buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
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
import { ForgeChip } from "./components/ForgeChip";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import { ForgeTemplateGrid } from "./components/ForgeTemplateGrid";

const CATEGORY = "categoria";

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
  return { found, filters, shown: sortTemplates(filters.visible, filters.order) };
}

export function ForgeTemplatesPage() {
  const { campaign, fallback } = useCampaignRoute();
  const [query, setQuery] = useState("");
  const { found, filters, shown } = useTemplateBrowse(query);
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  const chosen = filters.selection[CATEGORY] ?? [];
  const categories = filters.groups.find(({ key }) => key === CATEGORY)?.options ?? [];
  const showAll = () => {
    setQuery("");
    filters.clear();
  };

  return (
    <>
      <PageHeader title="Forja">
        <BrowseTools>
          <ForgeTabs campaignId={campaign.id} current="modelos" />
          <div className="flex gap-2 min-w-0 [&>:first-child]:flex-1" data-browse-search="">
            <SearchField
              tone="desk"
              label="Procurar nos modelos"
              placeholder="Carta, jornal, celular…"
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
          </div>
          <Link
            to={forgeEditorPath(campaign.id, { image: true })}
            className={buttonClass("secondary", "ml-auto max-md:w-full")}
          >
            <IconPhotoUp aria-hidden="true" />
            Começar de uma imagem
          </Link>
        </BrowseTools>
      </PageHeader>
      <div data-forge-page="" className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <div
          className="flex flex-wrap gap-2 p-0.5 max-md:flex-nowrap max-md:overflow-x-auto max-md:[scrollbar-width:none]"
          role="group"
          aria-label="Categorias"
        >
          <ForgeChip
            label="Todos"
            count={found.length}
            pressed={chosen.length === 0}
            onClick={() => filters.choose(CATEGORY, null)}
          />
          {categories.map(({ value, label, count }) => (
            <ForgeChip
              key={value}
              label={label}
              count={count}
              pressed={chosen.includes(value)}
              onClick={() => filters.choose(CATEGORY, value)}
            />
          ))}
        </div>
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
