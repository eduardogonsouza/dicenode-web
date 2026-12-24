import { z } from "zod";
import { list } from "@/utils/schema";
import type { CatalogEntry, ItemDef, OrdemCatalog, PowerDef } from "@/types/ordem";

const text = z.string().catch("");
const pages = list(z.number(), Number.POSITIVE_INFINITY);

const nexRow = z.object({
  nex_percentual: z.number(),
  habilidades: list(z.string(), Number.POSITIVE_INFINITY),
  limite_pe: z.number(),
});

const entryDetails = z.object({
  extra: z
    .object({
      fonte: z.object({ paginas_livro: pages }).catch({ paginas_livro: [] }),
      custo_pe: z.number().nullable().catch(null),
      duracao: text,
      frequencia: text,
      itens_categoria_0: text,
    })
    .catch({
      fonte: { paginas_livro: [] },
      custo_pe: null,
      duracao: "",
      frequencia: "",
      itens_categoria_0: "",
    }),
  nexTable: list(nexRow, Number.POSITIVE_INFINITY),
  equipment: text,
  requirements: text,
});

const creditNotes = z.object({ credit: z.record(z.string(), z.string()).catch({}) });

export type EntryDetails = z.output<typeof entryDetails>;

const BOOKS: Record<string, string> = {
  base: "Livro de regras",
  horror: "Sobrevivendo ao Horror",
  origens_extras_print: "Origens extras",
  informacao_usuario: "Informado pelo usuário",
};

const POWER_KINDS: Record<string, string> = {
  origem: "Poder de origem",
  poder_de_classe: "Poder de classe",
  poder_geral: "Poder geral",
  poder_geral_reclassificado: "Poder geral",
};

const CREDIT_LIMITS: Record<string, string> = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto",
  ilimitado: "Ilimitado",
};

const PROFICIENCIES: Record<string, string> = {
  armas_simples: "Armas simples",
  armas_taticas: "Armas táticas",
  armas_pesadas: "Armas pesadas",
  protecoes_leves: "Proteções leves",
  protecoes_pesadas: "Proteções pesadas",
};

const GRIPS: Record<string, string> = {
  leve: "Leve",
  "uma-mao": "Uma mão",
  "duas-maos": "Duas mãos",
};

const PURPOSES: Record<string, string> = {
  "corpo-a-corpo": "Corpo a corpo",
  fogo: "Arma de fogo",
  disparo: "Arma de disparo",
};

export const CIRCLE_COST: Record<number, number> = { 1: 1, 2: 3, 3: 6, 4: 10 };

const optionsOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const PROFICIENCY_OPTIONS = optionsOf(PROFICIENCIES);

export const WEAPON_OPTIONS = {
  proficiency: optionsOf(PROFICIENCIES).filter((option) => option.value.startsWith("armas")),
  purpose: optionsOf(PURPOSES),
  grip: optionsOf(GRIPS),
};

export const gripLabel = (grip: string) => GRIPS[grip] ?? humanize(grip);

export const purposeLabel = (purpose: string) => PURPOSES[purpose] ?? humanize(purpose);

export const categoryLabel = (category: number) => ["0", "I", "II", "III", "IV"][category] ?? "0";

const ITEM_KIND_LABEL: Record<ItemDef["itemKind"], string> = {
  geral: "Item",
  protecao: "Proteção",
  municao: "Munição",
  amaldicoado: "Amaldiçoado",
};

export const itemKindLabel = (kind: ItemDef["itemKind"]) => ITEM_KIND_LABEL[kind];

export const circleLabel = (circle: number) => `${circle}º círculo`;

export const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function sentencesOf(text: string): string[] {
  return text
    .trim()
    .split(/(?<=\.)\s+(?=\p{Lu})/u)
    .filter(Boolean);
}

const UPGRADE_TARGETS: Record<string, string> = {
  arma: "Armas",
  municao: "Munições",
  protecao: "Proteções",
  acessorio: "Utensílios e vestimentas",
};

export const upgradeTargetLabel = (target: string) => UPGRADE_TARGETS[target] ?? humanize(target);

export interface RitualVersion {
  name: string;
  cost: string;
  effect: string;
  requirement: string | null;
}

const RITUAL_VERSION = /^(Discente|Verdadeiro)\s*\(([^)]*)\)\s*:\s*([\s\S]*)$/;
const REQUIREMENT = /\s*(Requer [^.]*)\.?\s*$/;

export function parseRitualVersion(text: string): RitualVersion | null {
  const match = RITUAL_VERSION.exec(text.trim());
  if (!match) {
    return null;
  }
  const [, name = "", cost = "", body = ""] = match;
  const requirement = REQUIREMENT.exec(body);
  return {
    name,
    cost,
    effect: requirement ? body.slice(0, requirement.index) : body,
    requirement: requirement?.[1] ?? null,
  };
}

export function powerClassOf(power: PowerDef, catalog: OrdemCatalog) {
  if (power.kind === "origem") {
    return "origem";
  }
  return catalog.findClass(power.classId)?.id ?? "geral";
}

export function powerClassLabel(value: string, catalog: OrdemCatalog) {
  if (value === "origem") {
    return "Origem";
  }
  return catalog.findClass(value)?.name ?? "Geral";
}

const CONDITION_GROUPS: Record<string, string> = {
  medo: "Medo",
  mental: "Mental",
  paralisia: "Paralisia",
  sentidos: "Sentidos",
  fadiga: "Fadiga",
};

export const CONDITION_GROUP_OPTIONS = optionsOf(CONDITION_GROUPS);

export const conditionGroupLabel = (group: string) => CONDITION_GROUPS[group] ?? null;

export const upgradeTypeLabel = (type: string) =>
  type === "maldicao" ? "Maldição" : "Modificação";

export function humanize(key: string) {
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ");
}

export function searchableText(value: unknown): string {
  if (typeof value === "string") return value;
  return value && typeof value === "object"
    ? Object.values(value).map(searchableText).join(" ")
    : "";
}

export function readDetails(entry: CatalogEntry): EntryDetails {
  return entryDetails.parse(entry.data);
}

export const bookLabel = (source: string) => BOOKS[source] ?? humanize(source);

export const powerKindLabel = (kind: string) => POWER_KINDS[kind] ?? humanize(kind);

export const proficiencyLabel = (key: string) => PROFICIENCIES[key] ?? humanize(key);

export const creditLabel = (limit: string) => CREDIT_LIMITS[limit] ?? limit;

export function sourceLine(entry: CatalogEntry, details: EntryDetails) {
  const found = details.extra.fonte.paginas_livro;
  if (found.length === 0) {
    return bookLabel(entry.source);
  }
  const first = Math.min(...found);
  const last = Math.max(...found);
  return `${bookLabel(entry.source)}, p. ${first === last ? first : `${first}–${last}`}`;
}

export function creditNote(entries: readonly CatalogEntry[], limit: string) {
  const rules = entries.find((entry) => entry.kind === "rules" && entry.slug === "patentes");
  const parsed = creditNotes.safeParse(rules?.data);
  return parsed.success ? (parsed.data.credit[limit] ?? "") : "";
}

export function grantingOrigin(catalog: OrdemCatalog, powerId: string) {
  return (
    catalog.origins.find((origin) =>
      origin.grants.some((grant) => grant.kind === "power" && grant.powerId === powerId),
    ) ?? null
  );
}
