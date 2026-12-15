import type { BrowseFacet, BrowseOrderOption } from "@/types/browse";
import type { ForgeTemplate, TemplateCategory, TemplateOrder } from "@/types/forge";

const CATEGORY_LABEL: Record<TemplateCategory, string> = {
  cartas: "Cartas",
  jornais: "Jornais",
  fichas: "Fichas",
  celular: "Celular",
  identidade: "Identidade",
  livros: "Livros",
  papeis: "Papéis",
  placas: "Placas",
  impressos: "Impressos",
  tecnologia: "Tecnologia",
  redes: "Redes sociais",
};

const CATEGORY_ORDER = Object.keys(CATEGORY_LABEL) as TemplateCategory[];

export type TemplateGroupId = "documentos" | "impressos" | "digital" | "tecnologia";

export interface TemplateGroup {
  id: TemplateGroupId;
  label: string;
  categories: readonly TemplateCategory[];
}

export const TEMPLATE_GROUPS: readonly TemplateGroup[] = [
  {
    id: "documentos",
    label: "Cartas e papéis",
    categories: ["cartas", "fichas", "identidade", "papeis"],
  },
  {
    id: "impressos",
    label: "Imprensa e placas",
    categories: ["jornais", "livros", "impressos", "placas"],
  },
  {
    id: "digital",
    label: "Celular e redes",
    categories: ["celular", "redes"],
  },
  {
    id: "tecnologia",
    label: "Telas e tecnologia",
    categories: ["tecnologia"],
  },
];

export function templatesInGroup(
  templates: readonly ForgeTemplate[],
  groupId: TemplateGroupId | null,
): ForgeTemplate[] {
  if (!groupId) return [...templates];
  const group = TEMPLATE_GROUPS.find((entry) => entry.id === groupId);
  if (!group) return [...templates];
  return templates.filter((template) => group.categories.includes(template.category));
}

export const TEMPLATE_ORDERS: readonly BrowseOrderOption<TemplateOrder>[] = [
  { value: "categoria", label: "Categoria" },
  { value: "nome", label: "Nome" },
];

export const TEMPLATE_FACETS: readonly BrowseFacet<ForgeTemplate>[] = [
  {
    key: "categoria",
    label: "Categoria",
    valueOf: (template) => template.category,
    labelOf: (value) => CATEGORY_LABEL[value as TemplateCategory] ?? value,
    order: CATEGORY_ORDER,
  },
];

const byName = (left: ForgeTemplate, right: ForgeTemplate) =>
  left.name.localeCompare(right.name, "pt-BR");

const byCategory = (left: ForgeTemplate, right: ForgeTemplate) =>
  CATEGORY_ORDER.indexOf(left.category) - CATEGORY_ORDER.indexOf(right.category) ||
  byName(left, right);

export function sortTemplates(
  templates: readonly ForgeTemplate[],
  order: TemplateOrder,
): ForgeTemplate[] {
  return templates.toSorted(order === "nome" ? byName : byCategory);
}

export function templateSections(templates: readonly ForgeTemplate[]) {
  return CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABEL[category],
    templates: templates.filter((template) => template.category === category),
  })).filter((section) => section.templates.length > 0);
}

export function categoryLabel(category: TemplateCategory): string {
  return CATEGORY_LABEL[category];
}

export function forgePagePath(campaignId: string): string {
  return `/campanhas/${campaignId}/forja`;
}

export function forgeTemplatesPath(campaignId: string): string {
  return `${forgePagePath(campaignId)}/modelos`;
}

export function forgeEditorPath(
  campaignId: string,
  target: { templateId: string } | { documentId: string } | { image: true },
): string {
  const base = `${forgePagePath(campaignId)}/editor`;
  if ("documentId" in target) return `${base}/${target.documentId}`;
  if ("templateId" in target) return `${base}?modelo=${encodeURIComponent(target.templateId)}`;
  return `${base}?imagem=1`;
}

export function describeTemplate(template: ForgeTemplate): string {
  const texts = template.layers.filter((layer) => "text" in layer).length;
  const photos = template.layers.filter((layer) => "image" in layer && !layer.lock).length;
  const parts = [`${texts} ${texts === 1 ? "texto" : "textos"}`];
  if (photos) parts.push(`${photos} ${photos === 1 ? "foto" : "fotos"}`);
  return parts.join(" · ");
}
