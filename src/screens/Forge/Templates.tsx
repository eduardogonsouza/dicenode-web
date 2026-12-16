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
import { BROWSE_SEARCH } from "@/components/browseClasses";
import { FORGE_PAGE } from "@/components/forgeClasses";

const FORGE_TEMPLATE_JUMP = "flex flex-wrap gap-[var(--space-2)] mb-[var(--space-4)]";

const FORGE_TEMPLATE_CHIP = [
  "inline-flex items-center gap-1.5 min-h-[var(--control-height,36px)] py-0 px-3.5 [font:600_var(--text-sm)/1_var(--font-sans)]",
  "text-text bg-raised border border-solid border-line-strong [border-radius:var(--radius-pill)] cursor-pointer",
  "[transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)]",
  "[&_span]:text-muted [&_span]:tabular-nums hover:not-aria-pressed:bg-hover-raised hover:not-aria-pressed:border-muted",
  "[&[aria-pressed=true]:not(:disabled)]:bg-brand-soft [&[aria-pressed=true]:not(:disabled)]:border-brand",
  "[&[aria-pressed=true]:not(:disabled)]:[box-shadow:inset_0_0_0_1px_var(--brand)]",
  "[&[aria-pressed=true]:not(:disabled)_span]:text-text",
  "[@media(hover:hover)]:[&[aria-pressed=true]:not(:disabled):hover]:bg-[#b026ff40]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
].join(" ");

const FORGE_TEMPLATE_SECTION =
  "[scroll-margin-top:var(--space-6)] [[data-forge-template-section]+&]:mt-[var(--space-8)] [&_h2]:m-[0_0_var(--space-3)] [&_h2]:[font:700_var(--text-xl)/1.2_var(--font-sans)] [&_h2]:text-text";

const FORGE_TEMPLATES_START =
  "flex flex-wrap items-center justify-between gap-3 m-[4px_0_16px] [&_p]:max-w-[62ch] [&_p]:[font:400_var(--text-md)/1.5_var(--font-sans)] [&_p]:text-muted";

const SEARCH_END = `${BROWSE_SEARCH} ml-auto`;

const SECTION_PREVIEW = 8;
const PHONE_SECTION_PREVIEW = 4;

const SHOW_MORE = "mt-3";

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
    <nav className={FORGE_TEMPLATE_JUMP} aria-label="Grupos de modelos">
      <button
        type="button"
        className={FORGE_TEMPLATE_CHIP}
        aria-pressed={activeGroup === null}
        onClick={() => onSelect(null)}
      >
        Todos <span>{templates.length}</span>
      </button>
      {counts.map((group) => (
        <button
          key={group.id}
          type="button"
          className={FORGE_TEMPLATE_CHIP}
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
          data-forge-template-section=""
          className={FORGE_TEMPLATE_SECTION}
          aria-labelledby={`modelos-${category}-titulo`}
        >
          <h2 id={`modelos-${category}-titulo`}>{label}</h2>
          <ForgeTemplateGrid
            templates={expanded.has(category) ? inside : inside.slice(0, preview)}
            campaignId={campaignId}
          />
          {!expanded.has(category) && inside.length > preview && (
            <Button
              className={SHOW_MORE}
              onClick={() => setExpanded(new Set(expanded).add(category))}
            >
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
          <div className={SEARCH_END} data-browse-search="">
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
      <div className={FORGE_TEMPLATES_START}>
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
      <div data-forge-page="" className={FORGE_PAGE}>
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
