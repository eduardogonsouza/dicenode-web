import type { z } from "zod";
import type { forgeDocumentSchema, forgeListSchema } from "@/utils/forge/schema";

export type ForgeDocument = z.output<typeof forgeDocumentSchema>;
export type ForgeList = z.output<typeof forgeListSchema>;
export type ForgeKind = ForgeDocument["kind"];

export type TemplateCategory =
  "cartas" | "jornais" | "fichas" | "celular" | "identidade" | "livros" | "papeis";

export type TemplateOrder = "categoria" | "nome";

export interface ForgeTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
}
