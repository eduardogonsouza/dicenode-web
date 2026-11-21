import type { z } from "zod";
import type { forgeDocumentSchema } from "@/utils/forge/schema";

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
