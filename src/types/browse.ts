import type { Facet } from "@/utils/catalog/facets";

export type BrowseView = "list" | "grid";

export type AgentOrder = "editado" | "nome" | "nex";

export type CreatureOrder = "vd" | "nome";

export type CampaignOrder = "mexida" | "nome" | "criada";

export interface BrowseOrderOption<O extends string> {
  value: O;
  label: string;
}

export interface BrowseFacet<T> extends Facet<T> {
  label: string;
  elementOf?: (value: string) => string | undefined;
}

interface BrowseOption {
  value: string;
  label: string;
  count: number;
  element?: string;
}

export interface BrowseGroup {
  key: string;
  label: string;
  options: BrowseOption[];
}

export interface ChosenFilter {
  key: string;
  value: string;
  label: string;
}
