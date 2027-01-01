import { describe, expect, it } from "vitest";
import type { CharacterRecord } from "@/types/character";
import { emptyCharacterData, normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals } from "@/utils/characters/sheet";
import { readAgent, readAnyAgent, writeAgent } from "@/utils/transfer/agents";
import { parseTransfer } from "@/utils/transfer/file";
import { aiInstructions } from "@/utils/transfer/instructions";
import { SYSTEMS } from "@/utils/systems/systems";
import { catalog } from "./bookCatalog";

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

    const ordemPrompt = aiInstructions("agentes", catalog, "ordem-paranormal");
    expect(ordemPrompt).toContain('"nex"');
    expect(ordemPrompt).not.toContain("talentos");
    expect(ordemPrompt).not.toContain("classeDeArmadura");

    const fantasyPrompt = aiInstructions("agentes", catalog, "fantasia-5e");
    expect(fantasyPrompt).toContain('"sistema": "fantasia-5e"');
    expect(fantasyPrompt).toContain("classeDeArmadura");
    expect(fantasyPrompt).not.toContain("nex");
    expect(fantasyPrompt).not.toContain("talentos");
    expect(fantasyPrompt).not.toContain("Ordem Paranormal");

    const survivalPrompt = aiInstructions("agentes", catalog, "sobrevivencia-zumbi");
    expect(survivalPrompt).toContain('"sistema": "sobrevivencia-zumbi"');
    expect(survivalPrompt).toContain("talentos");
    expect(survivalPrompt).not.toContain("nex");
    expect(survivalPrompt).not.toContain("classeDeArmadura");
    expect(survivalPrompt).not.toContain("Ordem Paranormal");

    const freePrompt = aiInstructions("agentes", catalog, "livre");
    expect(freePrompt).toContain('"sistema": "livre"');
    expect(freePrompt).toContain("barras");
    expect(freePrompt).not.toContain("nex");
    expect(freePrompt).not.toContain("talentos");
    expect(freePrompt).not.toContain("Ordem Paranormal");

    const neutralPrompt = aiInstructions("agentes", catalog);
    expect(neutralPrompt).not.toContain("de Ordem Paranormal");
    expect(neutralPrompt.toLowerCase()).toContain("pergunte");
    for (const system of SYSTEMS) {
      expect(neutralPrompt).toContain(`"${system.slug}"`);
      const prompt = aiInstructions("agentes", catalog, system.slug);
      const parsed = parseTransfer(prompt.split("\n\n")[2]!, "agentes");
      const read = readAnyAgent(parsed.items[0]!, catalog);
      expect(read.problem).toBeNull();
      expect(read.draft?.system).toBe(system.slug);
    }

    const legacy = readAnyAgent({ nome: "Sem Sistema" }, catalog);
    expect(legacy.draft?.system).toBe("ordem-paranormal");
  });
});
