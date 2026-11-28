import type { z } from "zod";
import type { forgeDocumentSchema } from "@/utils/forge/schema";
import type { forgeDesignSchema } from "@/utils/forge/design";

export type ForgeDocument = z.output<typeof forgeDocumentSchema>;
export type ForgeKind = ForgeDocument["kind"];

export type TemplateCategory =
  "cartas" | "jornais" | "fichas" | "celular" | "identidade" | "livros" | "papeis";

export type TemplateOrder = "categoria" | "nome";

export type DocumentOrder = "recentes" | "nome";

export interface ForgeTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
}

export type ForgeImage =
  | "papel-velho"
  | "fibra"
  | "pergaminho"
  | "pautado-amassado"
  | "kraft"
  | "pasta-manila"
  | "couro"
  | "capa-couro"
  | "retrato-homem-1"
  | "retrato-homem-2"
  | "retrato-mulher-1"
  | "retrato-mulher-2"
  | "rua-neblina"
  | "casa-abandonada"
  | "cidade-noite";

export interface ForgeImageCredit {
  file: string;
  page: string;
  author: string;
  license: string;
  licenseUrl: string | null;
}

export type ForgeDesign = z.output<typeof forgeDesignSchema>;
