import { describe, expect, it } from "vitest";
import { parseTransfer } from "@/utils/transfer/file";

describe("arquivo de importação", () => {
  it("recusa versão mais nova", () => {
    expect(() =>
      parseTransfer('{"dicenode":"homebrew","versao":2,"itens":[]}', "homebrew"),
    ).toThrow("Este arquivo é de uma versão mais nova do DiceNode.");
  });

  it("recusa chave perigosa", () => {
    expect(() =>
      parseTransfer('{"dicenode":"homebrew","itens":[{"nome":"A","__proto__":{}}]}', "homebrew"),
    ).toThrow("O arquivo tem um campo que não é permitido.");
  });
});
