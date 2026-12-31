import type { Icon } from "@tabler/icons-react";
import type { CharacterRecord, CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewDraft } from "@/types/ordem";
import type { FantasyKind } from "@/utils/catalog/fantasyKinds";
import type { KindSpec } from "@/utils/catalog/kinds";
import type { IdeaAgent, IdeaSources, Template } from "../ideas";
import type { Part, PartContext, PartOption } from "../questions";

interface FieldBase {
  key: string;
  from: string;
  label: string;
}

export interface RowsField extends FieldBase {
  type: "rows";
  add: string;
  of: readonly BrewField[];
}

export type BrewField =
  | (FieldBase & { type: "text"; limit?: number })
  | (FieldBase & { type: "long" | "dice" | "flag" })
  | (FieldBase & { type: "number"; min: number; max: number; options?: readonly PartOption[] })
  | (FieldBase & { type: "choice"; options: readonly PartOption[] })
  | (FieldBase & { type: "many"; options: readonly PartOption[]; withClasses?: boolean })
  | RowsField;

export interface Brew {
  kind: string;
  path: string;
  type: string;
  singular: string;
  feminine: boolean;
  icon: Icon;
  about: string;
  question: string;
  sample: string;
  nameStarts: readonly string[];
  textKey: string;
  withImage: boolean;
  fields: readonly BrewField[];
  parts: (context: PartContext) => Part[];
  brief: (values: CreatedValues, parts: readonly Part[]) => string;
  begin: (context: PartContext) => CreatedValues;
  start: (given: CreatedValues) => CreatedValues;
  read: (entry: CatalogEntry) => CreatedValues;
  write: (values: CreatedValues) => HomebrewDraft;
  copy: (entry: CatalogEntry) => CreatedValues;
  nameOf?: (values: CreatedValues) => string;
  line?: KindSpec["line"];
  book?: FantasyKind;
}

export interface BrewSystem {
  hint: string;
  pitch: string;
  emptyText: string;
  inCatalog: boolean;
  brews: readonly Brew[];
  ideaAgents: (records: readonly CharacterRecord[]) => IdeaAgent[];
  ideas: (sources: IdeaSources) => Template[];
}

type Named = Pick<Brew, "singular" | "feminine">;

export const newName = ({ singular, feminine }: Named) =>
  `${feminine ? "Nova" : "Novo"} ${singular.toLowerCase()}`;

export const withArticle = ({ singular, feminine }: Named) =>
  `${feminine ? "uma" : "um"} ${singular.toLowerCase()}`;

export const namesOnly: BrewSystem["ideaAgents"] = (records) =>
  records.map(({ name }) => ({ name, classId: "", resource: "pe-san" }));

export const titleOf = (brew: Brew, values: CreatedValues) =>
  brew.nameOf?.(values) ?? brew.singular;
