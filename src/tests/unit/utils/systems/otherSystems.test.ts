import { describe, expect, it } from "vitest";
import type { CharacterRecord } from "@/types/character";
import { agentsUsing } from "@/utils/campaigns/homebrew/inUse";
import { agentsByOwner } from "@/utils/campaigns/members";
import { agentFacets, sortAgents } from "@/utils/characters/agentBrowse";
import { agentSummary, agentSummaryLabel } from "@/utils/characters/agentSummary";
import { emptyCharacterData } from "@/utils/characters/normalize";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { normalizeFreeSheet } from "@/utils/systems/free/schema";
import { readAnyAgent, writeAgent } from "@/utils/transfer/agents";
import { readCreature, writeCreature } from "@/utils/transfer/bestiary";
import { withFittingSystem } from "@/utils/transfer/systems";
import { catalog } from "../transfer/bookCatalog";

const free: CharacterRecord = {
  id: "livre",
  ownerId: "bia",
  campaignId: null,
  name: "Bruna",
  playerName: "Bia",
  system: "livre",
  imageAssetId: null,
  revision: 1,
  vitalsRevision: 0,
  data: {
    v: 1,
    bars: [{ id: "vida", name: "Vida", max: 20 }],
    numbers: [{ id: "n", name: "Defesa", value: 14 }],
    rolls: [{ id: "r", name: "Correr", dice: "2d6+1" }],
    vitals: { vida: 12 },
    tempVitals: { vida: 3 },
    conditions: ["Com fome"],
    notes: "",
  },
  notes: null,
  deliveredUnseen: false,
  deletedAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
};

const ordem: CharacterRecord = {
  ...free,
  id: "ordem",
  ownerId: "rafa",
  system: "ordem-paranormal",
  data: { ...emptyCharacterData(), klass: { id: "combatente", label: "Combatente" } },
};

describe("fichas de outro sistema fora da ficha", () => {
  it("mostram o sistema no lugar de classe e NEX", () => {
    expect(agentSummary(free)).toBe("Livre");
    expect(agentSummary(ordem)).toBe("Combatente · NEX 5%");
    expect(agentSummary({ system: "outro", data: {} })).toBe("Sistema desconhecido");
    expect(agentsByOwner([free]).get("bia")?.bars).toMatchObject([{ name: "Vida", current: 12 }]);
  });

  it("diz o que o resumo do agente mostra em cada sistema", () => {
    expect(agentSummaryLabel("ordem-paranormal")).toBe("Classe");
    expect(agentSummaryLabel("fantasia-5e")).toBe("Classe");
    expect(agentSummaryLabel("sobrevivencia-zumbi")).toBe("Sistema");
    expect(agentSummaryLabel("livre")).toBe("Sistema");
    expect(agentSummaryLabel("outro")).toBe("Sistema");
  });

  it("ficam fora dos filtros de classe e de NEX", () => {
    const [facet] = agentFacets([], "eu").filter(({ key }) => key === "classe");
    expect(facet?.valueOf(free)).toBeNull();
    expect(sortAgents([free, ordem], "nex").map(({ id }) => id)).toEqual(["ordem", "livre"]);
    expect(agentsUsing({ kind: "class", slug: "" } as never, [free])).toEqual([]);
  });

  it("vão e voltam iguais em JSON", () => {
    const item = writeAgent(free);
    expect(item.sistema).toBe("livre");
    const { draft, detail, warnings } = readAnyAgent(item, catalog);
    expect(detail).toBe("Livre");
    expect(warnings).toEqual([]);
    expect(draft).toMatchObject({ name: "Bruna", system: "livre" });
    expect(draft?.data).toEqual(normalizeFreeSheet(free.data).data);
  });

  it("um arquivo sem sistema é de Ordem, e sistema desconhecido é recusado", () => {
    expect(readAnyAgent({ nome: "Lia" }, catalog).draft?.system).toBe("ordem-paranormal");
    expect(writeAgent(ordem)).not.toHaveProperty("sistema");
    expect(readAnyAgent({ nome: "Lia", sistema: "outro" }, catalog)).toMatchObject({
      draft: null,
      problem: "O sistema “outro” não existe neste site",
    });
    expect(readCreature({ nome: "Vulto", sistema: "outro" }).draft).toBeNull();
  });

  it("dá para escrever uma ficha Livre à mão", () => {
    const { draft } = readAnyAgent(
      {
        nome: "Bruna",
        sistema: "Livre",
        barras: [{ nome: "Vida", atual: 8, maximo: 10 }],
        numeros: { Defesa: 14 },
        rolagens: [{ nome: "Correr", dados: "2d6+1" }],
        notas: "Mora na vila.",
      },
      catalog,
    );
    const sheet = normalizeBlockSheet(draft?.data).data;
    expect(sheet.bars).toMatchObject([{ name: "Vida", max: 10 }]);
    expect(Object.values(sheet.vitals)).toEqual([8]);
    expect(sheet.numbers).toMatchObject([{ name: "Defesa", value: 14 }]);
    expect(sheet.rolls).toMatchObject([{ name: "Correr", dice: "2d6+1" }]);
    expect(sheet.notes).toContain("Mora na vila.");
  });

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

  it.each([
    ["livre", { items: [{ id: "i", name: "Nave", quantity: 2, text: "Voa", rolls: [] }] }],
    [
      "sobrevivencia-zumbi",
      {
        talents: [{ id: "t", name: "Sono leve", text: "Acorda fácil." }],
        gear: [{ id: "g", name: "Corda", skill: null, bonus: 0, quantity: 3, text: "" }],
      },
    ],
  ])("as listas de %s vão e voltam iguais em JSON", (system, lists) => {
    const item = writeAgent({ ...free, system, data: { v: 2, ...lists } } as never);
    const sent: unknown = JSON.parse(JSON.stringify(item));
    expect(readAnyAgent(sent as never, catalog).draft?.data).toMatchObject(lists);
  });

  it("criatura Livre vai e volta, e a campanha recusa o que não é dela", () => {
    const creature = { system: "livre", data: free.data, notes: "Só o mestre" };
    const item = writeCreature({
      name: "Vulto",
      token: null,
      imageAssetId: null,
      creature,
    } as never);
    const reading = readCreature(item);
    expect(reading.draft).toMatchObject({ system: "livre", data: free.data });
    expect(withFittingSystem(reading, "ordem-paranormal").problem).toBeNull();
    expect(withFittingSystem(readCreature({ nome: "Vulto" }), "livre")).toMatchObject({
      draft: null,
      problem: "É de Ordem Paranormal, e esta campanha é de Livre",
    });
    expect(withFittingSystem(readCreature({ nome: "Vulto" }), null).problem).toBeNull();
  });
});
