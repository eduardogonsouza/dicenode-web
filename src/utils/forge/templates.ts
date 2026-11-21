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
};

const CATEGORY_ORDER = Object.keys(CATEGORY_LABEL) as TemplateCategory[];

export const FORGE_TEMPLATES: readonly ForgeTemplate[] = [
  { id: "carta-lacrada", name: "Carta lacrada", category: "cartas" },
  { id: "bilhete", name: "Bilhete dobrado", category: "cartas" },
  { id: "telegrama", name: "Telegrama", category: "cartas" },
  { id: "recorte", name: "Recorte de jornal", category: "jornais" },
  { id: "jornal-antigo", name: "Página de jornal antigo", category: "jornais" },
  { id: "procurado", name: "Cartaz de procurado", category: "jornais" },
  { id: "ficha-policial", name: "Ficha policial", category: "fichas" },
  { id: "relatorio", name: "Relatório de missão", category: "fichas" },
  { id: "pasta", name: "Pasta confidencial", category: "fichas" },
  { id: "celular-bloqueado", name: "Celular bloqueado", category: "celular" },
  { id: "conversa", name: "Conversa no celular", category: "celular" },
  { id: "caixa-de-entrada", name: "Caixa de entrada", category: "celular" },
  { id: "cracha", name: "Crachá de acesso", category: "identidade" },
  { id: "certidao", name: "Certidão", category: "identidade" },
  { id: "diario", name: "Diário de capa dura", category: "livros" },
  { id: "mapa", name: "Mapa rabiscado", category: "papeis" },
  { id: "foto", name: "Foto instantânea", category: "papeis" },
  { id: "pergaminho", name: "Pergaminho", category: "papeis" },
];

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

export function categoryLabel(category: TemplateCategory): string {
  return CATEGORY_LABEL[category];
}

export function forgePagePath(campaignId: string): string {
  return `/campanhas/${campaignId}/forja`;
}

export function forgeTemplatesPath(campaignId: string): string {
  return `${forgePagePath(campaignId)}/modelos`;
}
