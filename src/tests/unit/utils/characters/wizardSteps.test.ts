import { describe, expect, it } from "vitest";
import { emptyWizardDraft } from "@/utils/characters/draft";
import { dropMissing, missingByStep } from "@/utils/characters/wizardSteps";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";

const entry = (kind: string, slug: string, name: string, data: Record<string, unknown>) => ({
  id: slug,
  ownerId: null,
  campaignId: null,
  kind,
  slug,
  name,
  source: "base",
  data,
});

const book = [
  entry("origin", "militar", "Militar", { grants: [{ kind: "skill-trained", skill: "tatica" }] }),
  entry("class", "combatente", "Combatente", {
    pv: { base: 20 },
    pe: { base: 2 },
    san: { base: 12 },
    skills: { trained: ["luta"], freeBase: 1 },
  }),
];
const homebrew = entry("origin", "faroleiro", "Faroleiro", {
  grants: [{ kind: "skill-choice", from: ["percepcao", "vontade"], count: 1 }],
});
const catalog = buildOrdemCatalog(book);
const campaignCatalog = buildOrdemCatalog([...book, homebrew]);

const complete = {
  ...emptyWizardDraft(),
  name: "Helena",
  originId: "faroleiro",
  classId: "combatente",
  attributes: { agi: 2, for: 2, int: 1, pre: 2, vig: 2 },
  choices: { "origem-0": ["percepcao"], "classe-livres": ["atletismo"] },
};

describe("pendências do assistente", () => {
  it("lista as cinco no rascunho vazio e nenhuma quando tudo foi escolhido", () => {
    expect(missingByStep(emptyWizardDraft(), catalog)).toEqual([
      "Escolha uma origem",
      "Escolha uma classe",
      "Distribua 4 pontos",
      "Escolha as perícias",
      "Dê um nome ao agente",
    ]);
    expect(missingByStep(complete, campaignCatalog)).toEqual([null, null, null, null, null]);
    expect(missingByStep({ ...complete, choices: {} }, campaignCatalog)[3]).toBe(
      "Escolha mais 2 perícias",
    );
  });

  it("tira do rascunho o que a outra campanha não tem e diz o nome", () => {
    const { draft, dropped } = dropMissing(complete, catalog, campaignCatalog);
    expect(dropped).toEqual(["Faroleiro"]);
    expect(draft.originId).toBeNull();
    expect(draft.classId).toBe("combatente");
    expect(draft.choices).toEqual({ "classe-livres": ["atletismo"] });
    expect(missingByStep(draft, catalog)[0]).toBe("Escolha uma origem");
  });

  it("devolve o mesmo rascunho quando nada se perde", () => {
    const result = dropMissing(complete, campaignCatalog, campaignCatalog);
    expect(result.draft).toBe(complete);
    expect(result.dropped).toEqual([]);
  });
});
