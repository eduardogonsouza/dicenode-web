import { describe, expect, it } from "vitest";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import type { CatalogEntry } from "@/types/ordem";
import {
  emptyWizardDraft,
  missingChoices,
  selectClass,
  selectOrigin,
  setAttribute,
  stepStatus,
} from "@/utils/characters/draft";

const entry = (
  kind: string,
  slug: string,
  name: string,
  data: Record<string, unknown>,
): CatalogEntry => ({
  id: `${kind}-${slug}`,
  kind,
  slug,
  name,
  source: "base",
  ownerId: null,
  campaignId: null,
  data,
});

const catalog = buildOrdemCatalog([
  entry("class", "combatente", "Combatente", {
    pv: { base: 20, perNex: 4, attribute: "vig", attributeInGain: true },
    pe: { base: 2, perNex: 2, attribute: "pre", attributeInGain: true },
    san: { base: 12, perNex: 3, attribute: null },
    skills: {
      choices: [
        { count: 1, from: ["luta", "pontaria"] },
        { count: 1, from: ["fortitude", "reflexos"] },
      ],
      freeBase: 1,
      freeUsesIntellect: true,
      trained: [],
    },
  }),
  entry("origin", "militar", "Militar", {
    description: "Serviu numa força armada.",
    grants: [
      { kind: "skill-trained", skill: "pontaria" },
      { kind: "skill-trained", skill: "tatica" },
    ],
  }),
]);

function agent() {
  return selectClass(selectOrigin(emptyWizardDraft(), "militar"), "combatente");
}

describe("stepStatus", () => {
  it("blocks only origin, class and name", () => {
    expect(stepStatus(0, emptyWizardDraft(), catalog).blocked).toBe(
      "Escolha uma origem para continuar.",
    );
    expect(stepStatus(1, selectOrigin(emptyWizardDraft(), "militar"), catalog).blocked).toBe(
      "Escolha uma classe para continuar.",
    );
    expect(stepStatus(4, agent(), catalog).blocked).toBe("Dê um nome ao agente.");
    expect(stepStatus(4, { ...agent(), name: "Ana" }, catalog).blocked).toBeNull();
  });

  it("warns about skills left and recounts when the intellect changes", () => {
    const draft = agent();
    expect(missingChoices(draft, catalog)).toBe(4);
    const status = stepStatus(3, draft, catalog);
    expect(status.blocked).toBeNull();
    expect(status.warning).toBe("Faltam 4 perícias. Pode escolher depois na ficha.");
    const chosen = { ...draft, choices: { "classe-0": ["luta"], "classe-livres": ["atletismo"] } };
    expect(missingChoices(chosen, catalog)).toBe(2);
    const smarter = setAttribute(chosen, "int", 2);
    expect(smarter.choices).toEqual({});
    expect(missingChoices(smarter, catalog)).toBe(5);
  });
});
