import { describe, expect, it } from "vitest";
import type { RawItem, Reading, TransferKind } from "@/types/transfer";
import { readAgent } from "@/utils/transfer/agents";
import { readCreature, readObject } from "@/utils/transfer/bestiary";
import { parseTransfer } from "@/utils/transfer/file";
import { HOMEBREW_TYPES, readHomebrew } from "@/utils/transfer/homebrew";
import { aiInstructions, EXAMPLES } from "@/utils/transfer/instructions";
import { catalog } from "./bookCatalog";

const KINDS = ["agentes", "criaturas", "objetos", "homebrew"] as const;
const FOUND = { classId: () => "classe", powerId: () => "poder" };

const readers: Record<TransferKind, (item: RawItem) => Reading<unknown>> = {
  agentes: (item) => readAgent(item, catalog),
  criaturas: readCreature,
  objetos: readObject,
  homebrew: (item) => readHomebrew(item, FOUND),
};

describe("instruções para IA", () => {
  it.each(KINDS)("o exemplo de %s abre sem problema", (kind) => {
    const { items } = parseTransfer(EXAMPLES[kind], kind);
    expect(items.map((item) => readers[kind](item).problem)).toEqual(items.map(() => null));
  });

  it.each(["criaturas", "objetos", "homebrew"] as const)(
    "o exemplo de %s só usa opções que existem",
    (kind) => {
      const { items } = parseTransfer(EXAMPLES[kind], kind);
      expect(items.flatMap((item) => readers[kind](item).warnings)).toEqual([]);
    },
  );

  it("o exemplo de homebrew cobre todos os tipos", () => {
    const types = parseTransfer(EXAMPLES.homebrew, "homebrew").items.map(({ tipo }) => tipo);
    expect(new Set(types)).toEqual(new Set(Object.keys(HOMEBREW_TYPES)));
  });

  it("lista os nomes do catálogo e nenhum texto do livro", () => {
    const text = aiInstructions("agentes", catalog);
    expect(text).toContain("Combatente");
    expect(text).toContain("Aniquilador");
    expect(text).not.toContain(catalog.origins[0]!.description);
  });

  it("mostra as opções válidas do homebrew", () => {
    expect(aiInstructions("homebrew", catalog)).toContain("Corpo a corpo");
  });
});
