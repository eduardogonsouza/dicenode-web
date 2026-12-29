import { describe, expect, it } from "vitest";
import type { CharacterRecord } from "@/types/character";
import { emptyCharacterData, normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals } from "@/utils/characters/sheet";
import { readAgent, writeAgent } from "@/utils/transfer/agents";
import { catalog } from "./bookCatalog";

const HOMEBREW_ID = "33333333-3333-4333-8333-333333333333";

const record: CharacterRecord = {
  id: "ficha",
  ownerId: "dono-da-ficha",
  campaignId: "campanha-da-ficha",
  name: "Lia Prado",
  playerName: "Rafa",
  system: "ordem-paranormal",
  imageAssetId: "11111111-1111-4111-8111-111111111111",
  revision: 3,
  vitalsRevision: 0,
  data: {
    ...emptyCharacterData(),
    klass: { id: "combatente", label: "Combatente" },
    powers: [{ id: "poder-meu", label: "Só meu", description: "Texto" }],
    inventory: {
      credit: 0,
      prestige: 0,
      rank: null,
      items: [{ uid: "item-1", source: { kind: "free" }, name: "Mapa", slots: 1, quantity: 1 }],
    },
  },
  notes: null,
  deliveredUnseen: false,
  deletedAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
};

describe("agente em JSON", () => {
  it("monta a ficha pelos nomes", () => {
    const { draft, warnings, detail } = readAgent(
      {
        nome: "Lia Prado",
        classe: "combatente",
        origem: "Policial",
        trilha: "Aniquilador",
        nex: "35%",
        atributos: { agi: 3, vig: "2" },
        pericias: ["Luta"],
        poderes: ["Artista Marcial"],
        rituais: ["Decadencia"],
        itens: ["Pistola", { nome: "Mapa", quantidade: "2" }],
        historia: "Veio do interior.",
      },
      catalog,
    );
    const data = draft!.data;
    expect(detail).toBe("Combatente · NEX 35%");
    expect(warnings).toEqual(["Fora do catálogo, entra como texto da ficha: Mapa"]);
    expect(data.klass?.id).toBe("combatente");
    expect(data.trail?.id).toBe("aniquilador");
    expect(data.progression.nex).toBe(35);
    expect(data.attributes).toMatchObject({ agi: 3, vig: 2, pre: 1 });
    expect(data.skills.luta).toEqual({ trained: 5, other: 0 });
    expect(data.skills.pontaria).toEqual({ trained: 5, other: 0 });
    expect(data.powers.map(({ label }) => label)).toContain("Artista Marcial");
    expect(data.rituals[0]?.id).toBe("decadencia");
    expect(data.attacks.map(({ name }) => name)).toEqual(["Pistola"]);
    expect(data.inventory.items.find(({ name }) => name === "Mapa")?.quantity).toBe(2);
    expect(data.identity.background).toBe("Veio do interior.");
    expect(data.vitals.pv).toBe(maxVitals(data, catalog)?.pv);
    expect(data.vitals.pv).toBeGreaterThan(20);
  });

  it("divide o bônus da perícia em treino e outros", () => {
    const { draft } = readAgent({ nome: "L", pericias: { Luta: 12 } }, catalog);
    expect(draft!.data.skills.luta).toEqual({ trained: 10, other: 2 });
  });

  it("não repete o ataque que o arquivo já traz", () => {
    const { draft } = readAgent(
      {
        nome: "L",
        itens: ["Pistola"],
        ataques: [{ nome: "Pistola", dano: "2d6", critico: "19/x3" }],
      },
      catalog,
    );
    expect(draft!.data.attacks).toHaveLength(1);
    expect(draft!.data.attacks[0]).toMatchObject({ damage: "2d6", critical: 19, multiplier: 3 });
  });

  it("usa o valor inicial quando o tipo está trocado", () => {
    const { draft } = readAgent(
      { nome: "L", nex: "muito", atributos: "fortes", poderes: 3 },
      catalog,
    );
    expect(draft!.data.progression.nex).toBe(5);
    expect(draft!.data.attributes.for).toBe(1);
  });

  it("avisa a classe que não existe", () => {
    expect(readAgent({ nome: "L", classe: "Vigia" }, catalog).warnings).toEqual([
      "Classe “Vigia” não encontrada",
    ]);
  });

  it("religa pelo nome o que tem outro id aqui", () => {
    const dados = {
      ...emptyCharacterData(),
      klass: { id: HOMEBREW_ID, label: "Combatente" },
      powers: [
        { id: HOMEBREW_ID, label: "Artista marcial" },
        { id: HOMEBREW_ID, label: "Sumido" },
      ],
    };
    const { draft, warnings } = readAgent({ nome: "L", dados }, catalog);
    expect(draft!.data.klass?.id).toBe("combatente");
    expect(draft!.data.powers[0]?.id).toBe("artista-marcial");
    expect(warnings).toEqual(["Fora do catálogo, entra como texto da ficha: Sumido"]);
  });

  it("vai e volta sem ids de dono nem de campanha", () => {
    const item = writeAgent(record);
    expect(JSON.stringify(item)).not.toContain(record.ownerId);
    expect(JSON.stringify(item)).not.toContain(record.campaignId);
    const { draft, warnings } = readAgent(item, catalog);
    expect(warnings).toEqual([]);
    expect(draft).toMatchObject({
      name: "Lia Prado",
      playerName: "Rafa",
      imageAssetId: record.imageAssetId,
    });
    expect(draft!.data).toEqual(normalizeCharacter(record.data).data);
  });
});
