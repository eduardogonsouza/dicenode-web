import { describe, expect, it } from "vitest";
import { readAnyAgent } from "@/utils/transfer/agents";
import { catalog } from "../transfer/bookCatalog";

describe("fichas de outro sistema fora da ficha", () => {
  it("escrita à mão, a ficha leva itens, talentos e equipamento", () => {
    const free = readAnyAgent(
      {
        nome: "Bruna",
        sistema: "Livre",
        itens: [
          "Corda",
          {
            nome: "Nave",
            quantidade: 2,
            descricao: "Leva quatro.",
            rolagens: [{ nome: "Canhão", dados: "2d6+1" }],
          },
        ],
      },
      catalog,
    );
    expect(free.draft?.data).toMatchObject({
      v: 2,
      items: [
        { name: "Corda", quantity: 1, text: "", rolls: [] },
        {
          name: "Nave",
          quantity: 2,
          text: "Leva quatro.",
          rolls: [{ name: "Canhão", dice: "2d6+1" }],
        },
      ],
    });
    const survivor = readAnyAgent(
      {
        nome: "Rita",
        sistema: "sobrevivencia-zumbi",
        talentos: [{ nome: "Sono leve", descricao: "Acorda fácil." }],
        equipamento: [{ nome: "Lanterna", pericia: "Atenção", bonus: 1, quantidade: 3 }, "Corda"],
      },
      catalog,
    );
    expect(survivor.draft?.data).toMatchObject({
      v: 2,
      talents: [{ name: "Sono leve", text: "Acorda fácil." }],
      gear: [
        { name: "Lanterna", skill: "atencao", bonus: 1, quantity: 3 },
        { name: "Corda", skill: null, bonus: 0, quantity: 1 },
      ],
    });
  });
});
