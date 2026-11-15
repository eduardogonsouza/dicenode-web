import type { CreatedValues } from "@/features/characters/createdValues";
import type { HomebrewKind } from "@/types/homebrew";
import type { CatalogEntry } from "@/types/ordem";
import { homebrewValues } from "./homebrew";
import { startingValues } from "./homebrewDefaults";

export const KIND_NAME: Record<HomebrewKind, string> = {
  weapon: "arma",
  item: "item",
  upgrade: "melhoria",
  power: "poder",
  ritual: "ritual",
  condition: "condição",
  origin: "origem",
  class: "classe",
  trail: "trilha",
};

const FEMININE: readonly HomebrewKind[] = [
  "weapon",
  "upgrade",
  "condition",
  "origin",
  "class",
  "trail",
];

export function newEntryName(kind: HomebrewKind) {
  return `${FEMININE.includes(kind) ? "Nova" : "Novo"} ${KIND_NAME[kind]}`;
}

export function withArticle(kind: HomebrewKind) {
  return `${FEMININE.includes(kind) ? "uma" : "um"} ${KIND_NAME[kind]}`;
}

export function emptyTitle(kind: HomebrewKind) {
  return `${FEMININE.includes(kind) ? "Nenhuma" : "Nenhum"} ${KIND_NAME[kind]} nesta campanha`;
}

export function firstValues(kind: HomebrewKind, from?: CatalogEntry): CreatedValues {
  return startingValues(kind, from ? homebrewValues(from) : { name: newEntryName(kind) });
}
