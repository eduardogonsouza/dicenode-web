import { useState } from "react";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { ResultLine } from "@/components/ResultLine";
import { Link } from "react-router";
import { IconPhotoUp, IconSearchOff } from "@tabler/icons-react";
import { Button, buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { ForgeTemplateGrid } from "./components/ForgeTemplateGrid";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { useMediaQuery } from "@/hooks/browser";
import { FORGE_TEMPLATES } from "@/utils/forge/catalog";
import {
  TEMPLATE_FACETS,
  TEMPLATE_GROUPS,
  TEMPLATE_ORDERS,
  categoryLabel,
  forgeEditorPath,
  sortTemplates,
  templateSections,
  templatesInGroup,
  type TemplateGroupId,
} from "@/utils/forge/templates";
import type { ForgeTemplate } from "@/types/forge";
import { searchBy } from "@/utils/search";
import { ForgePlayerNotice } from "./components/ForgePlayerNotice";
import { ForgeTabs } from "./components/ForgeTabs";
import browse from "@/styles/browse.module.scss";
import styles from "@/styles/forge.module.scss";

const SECTION_PREVIEW = 8;
const PHONE_SECTION_PREVIEW = 4;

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

function TemplateGroupBar({
  templates,
  activeGroup,
  onSelect,
}: {
  templates: readonly ForgeTemplate[];
  activeGroup: TemplateGroupId | null;
  onSelect: (group: TemplateGroupId | null) => void;
}) {
  const counts = TEMPLATE_GROUPS.map((group) => ({
    ...group,
    count: templatesInGroup(templates, group.id).length,
  })).filter((group) => group.count > 0);
  if (counts.length <= 1) return null;

  return (
    <nav className={styles.forgeTemplateJump} aria-label="Grupos de modelos">
      <button
        type="button"
        className={styles.forgeTemplateChip}
        aria-pressed={activeGroup === null}
        onClick={() => onSelect(null)}
      >
        Todos <span>{templates.length}</span>
      </button>
      {counts.map((group) => (
        <button
          key={group.id}
          type="button"
          className={styles.forgeTemplateChip}
          aria-pressed={activeGroup === group.id}
          onClick={() => onSelect(activeGroup === group.id ? null : group.id)}
        >
          {group.label} <span>{group.count}</span>
        </button>
      ))}
    </nav>
  );
}

function TemplateSections({
  templates,
  campaignId,
}: {
  templates: readonly ForgeTemplate[];
  campaignId: string;
}) {
  const sections = templateSections(templates);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const preview = useMediaQuery("(max-width: 760px)") ? PHONE_SECTION_PREVIEW : SECTION_PREVIEW;
  return (
    <>
      {sections.map(({ category, label, templates: inside }) => (
        <section
          key={category}
          id={`modelos-${category}`}
          className={styles.forgeTemplateSection}
          aria-labelledby={`modelos-${category}-titulo`}
        >
          <h2 id={`modelos-${category}-titulo`}>{label}</h2>
          <ForgeTemplateGrid
            templates={expanded.has(category) ? inside : inside.slice(0, preview)}
            campaignId={campaignId}
          />
          {!expanded.has(category) && inside.length > preview && (
            <Button className="mt-3" onClick={() => setExpanded(new Set(expanded).add(category))}>
              Ver todos os {inside.length} modelos de {label}
            </Button>
          )}
        </section>
      ))}
    </>
  );
}

export function ForgeTemplatesPage() {
  const { campaign, fallback } = useCampaignRoute();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<TemplateGroupId | null>(null);
  const { filters, shown } = useTemplateBrowse(query);
  if (!campaign) return fallback;
  if (campaign.role !== "master") return <ForgePlayerNotice campaign={campaign} />;

  const activeGroup = group && templatesInGroup(shown, group).length > 0 ? group : null;
  const displayed = templatesInGroup(shown, activeGroup);

  const toggleFilter = (key: string, value: string) => {
    setGroup(null);
    filters.toggle(key, value);
  };

  const clearFilters = () => {
    setGroup(null);
    filters.clear();
  };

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
            <FilterPopover active={filters.active} results={displayed.length}>
              <BrowseFilters
                groups={filters.groups}
                selection={filters.selection}
                order={filters.order}
                orders={TEMPLATE_ORDERS}
                onOrder={filters.setOrder}
                onToggle={toggleFilter}
                onClear={clearFilters}
              />
            </FilterPopover>
          </div>
        </BrowseTools>
      </PageHeader>
      <ResultLine
        count={displayed.length}
        noun={["modelo", "modelos"]}
        chosen={filters.chosen}
        onRemove={toggleFilter}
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
        <TemplateGroupBar templates={shown} activeGroup={activeGroup} onSelect={setGroup} />
        {displayed.length > 0 && filters.order === "categoria" ? (
          <TemplateSections templates={displayed} campaignId={campaign.id} />
        ) : displayed.length > 0 ? (
          <ForgeTemplateGrid templates={displayed} campaignId={campaign.id} />
        ) : (
          <EmptyState bare icon={IconSearchOff} title="Nenhum modelo encontrado">
            Tente outra palavra ou tire os filtros.
          </EmptyState>
        )}
      </div>
    </>
  );
}
