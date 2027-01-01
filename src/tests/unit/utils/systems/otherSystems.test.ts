import { describe, expect, it } from "vitest";
import { readAnyAgent } from "@/utils/transfer/agents";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { freeGuide, pickModel } from "@/utils/systems/guides/free";
import { catalog } from "../transfer/bookCatalog";

describe("fichas de outro sistema fora da ficha", () => {
  it("escrita à mão ou pelo guia, a ficha leva tudo o que foi posto nela", () => {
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

    const heroes = pickModel(freeGuide.blank(), "heroes");
    expect(freeGuide.build(heroes, [])).toMatchObject({
      v: 1,
      bars: [
        { name: "Vida", max: 20 },
        { name: "Energia", max: 10 },
      ],
      vitals: { vida: 20, energia: 10 },
      numbers: [
        { name: "Defesa", value: 12 },
        { name: "Nível", value: 1 },
      ],
      rolls: [{ dice: "1d20+3" }, { dice: "1d8+2" }, { dice: "1d20" }],
    });
    expect(freeGuide.missing(heroes, [])).toEqual([null, null, null, "Dê um nome ao agente"]);
    const empty = freeGuide.build(pickModel({ ...heroes, name: "Bia" }, "empty"), []);
    expect(empty).toMatchObject({ bars: [{ max: 10 }], numbers: [], rolls: [] });
    const broken = { ...heroes, rolls: [{ id: "r", name: "Golpe", dice: "força+2" }] };
    expect(freeGuide.missing(broken, [])[2]).toContain("Golpe");
  });
});
