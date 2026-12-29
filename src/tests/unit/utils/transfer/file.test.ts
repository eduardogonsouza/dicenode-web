import { describe, expect, it } from "vitest";
import { parseTransfer, transferText } from "@/utils/transfer/file";

const lia = { dicenode: "agente", nome: "Lia Prado" };

describe("arquivo de importação", () => {
  it("aceita um item solto e o singular", () => {
    expect(parseTransfer(JSON.stringify(lia), "agentes").items).toEqual([{ nome: "Lia Prado" }]);
  });

  it("lê o JSON dentro da resposta de uma IA", () => {
    const answer = `Claro! Aqui está:\n\`\`\`json\n${JSON.stringify(lia)}\n\`\`\`\nBom jogo!`;
    expect(parseTransfer(answer, "agentes").items).toHaveLength(1);
  });

  it("lê o JSON com texto depois e chaves no texto antes", () => {
    const json = JSON.stringify({ ...lia, nome: "Lia } Prado" });
    for (const answer of [
      `${json}\n\nEspero que ajude :}`,
      `${json}\n\`\`\``,
      `Segue {pronto}: ${json}`,
    ]) {
      expect(parseTransfer(answer, "agentes").items).toEqual([{ nome: "Lia } Prado" }]);
    }
  });

  it("não importa só o primeiro de dois JSON colados", () => {
    const json = JSON.stringify(lia);
    expect(() => parseTransfer(`${json}\n${json}`, "agentes")).toThrow(
      "O texto tem mais de um JSON. Importe um de cada vez.",
    );
  });

  it("conta a linha do erro no texto colado", () => {
    const answer =
      'Aqui:\n\n```json\n{\n  "dicenode": "agentes",\n  "itens": [\n    { "a": 1 "b": 2 }\n  ]\n}\n```';
    expect(() => parseTransfer(answer, "agentes")).toThrow(/^Erro na linha 7\./);
  });

  it("avisa que a resposta foi cortada", () => {
    expect(() => parseTransfer('{ "dicenode": "agentes", "itens": [', "agentes")).toThrow(
      /não é um JSON completo/,
    );
    expect(() => parseTransfer('```json\n{ "dicenode": "agentes",', "agentes")).toThrow(
      /não é um JSON completo/,
    );
  });

  it("aponta a tela certa", () => {
    expect(() => parseTransfer('{"dicenode":"criaturas","itens":[]}', "homebrew")).toThrow(
      "Este arquivo é de criaturas. Abra o Bestiário para importar.",
    );
  });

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

  it("ignora imagem que não é raster", () => {
    const file = `{"dicenode":"homebrew","itens":[{"nome":"A"}],"imagens":{"a":"data:image/svg+xml;base64,AA=="}}`;
    expect(parseTransfer(file, "homebrew").images.size).toBe(0);
  });

  it("vai e volta", () => {
    const images = new Map([["id", "data:image/webp;base64,AAAA"]]);
    const text = transferText("objetos", [{ nome: "Mesa" }], images);
    expect(parseTransfer(text, "objetos")).toEqual({
      kind: "objetos",
      items: [{ nome: "Mesa" }],
      images,
    });
  });
});
