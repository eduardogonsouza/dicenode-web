import { describe, expect, it } from "vitest";
import { readAnyAgent } from "@/utils/transfer/agents";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { catalog } from "../transfer/bookCatalog";

describe("fichas de outro sistema fora da ficha", () => {
  it("escrita à mão, a ficha leva itens, talentos, equipamento e defesas", () => {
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

    const defended = {
      nome: "Dora",
      sistema: "fantasia-5e",
      resistencias: ["Fogo", "veneno", "inventado"],
      vulnerabilidades: "frio",
    };
    const written = readAnyAgent(defended, catalog).draft?.data;
    expect(written).toMatchObject({
      v: 3,
      defenses: { resistant: ["fogo", "venenoso"], immune: [], vulnerable: ["frio"] },
    });
    const copied = { nome: "Dora", sistema: "fantasia-5e", dados: written };
    expect(readAnyAgent(copied, catalog).draft?.data).toEqual(written);
    for (const v of [1, 2]) {
      expect(normalizeFantasySheet({ v, klass: "Mago" })).toMatchObject({
        readOnly: false,
        data: { v: 1, klass: "Mago", defenses: { resistant: [], immune: [], vulnerable: [] } },
      });
    }
  });
});
