import { z } from "zod";
import { list } from "@/lib/schema";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";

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

export function humanize(key: string) {
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ");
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

export function powerGroup(entry: CatalogEntry, catalog: OrdemCatalog) {
  const power = catalog.findPower(entry.slug);
  if (!power) {
    return null;
  }
  if (power.kind === "origem") {
    return "Origem";
  }
  return catalog.findClass(power.classId)?.name ?? "Geral";
}

export function trailGroup(entry: CatalogEntry, catalog: OrdemCatalog) {
  return catalog.findClass(catalog.findTrail(entry.slug)?.classId)?.name ?? null;
}

export function grantingOrigin(catalog: OrdemCatalog, powerId: string) {
  return (
    catalog.origins.find((origin) =>
      origin.grants.some((grant) => grant.kind === "power" && grant.powerId === powerId),
    ) ?? null
  );
}
