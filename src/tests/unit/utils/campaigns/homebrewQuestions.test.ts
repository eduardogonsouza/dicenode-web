import { describe, expect, it } from "vitest";
import { homebrewData, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";
import { startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { firstValues } from "@/utils/campaigns/homebrew/newEntry";
import { partsOf, type Part } from "@/utils/campaigns/homebrew/questions";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";

const CLASSES = [{ value: "combatente", label: "Combatente" }];

const vital = { base: 20, perNex: 4, attribute: "vig", attributeInGain: true };

const SAVED: Record<HomebrewKind, Record<string, unknown>> = {
  ritual: {
    element: "medo",
    circle: 3,
    execution: "Reação",
    range: "Extremo",
    target: "1 ser",
    duration: "Cena",
    resistance: "Vontade anula",
    description: "Some.",
    upgrades: ["Discente: some mais."],
    imageAssetId: "img1",
  },
  weapon: {
    proficiency: "armas_taticas",
    grip: "duas-maos",
    purpose: "fogo",
    damage: "2d8+1",
    range: "",
    damageType: "fogo",
    critical: "19/x3",
    category: 2,
    slots: 2,
    note: "Solta faísca.",
    imageAssetId: "img1",
  },
  item: {
    itemKind: "protecao",
    category: 1,
    slots: 2,
    defense: 5,
    element: "",
    description: "Pesa.",
    imageAssetId: "img1",
  },
  power: {
    classId: "combatente",
    kind: "poder",
    cost: "4 por rodada",
    description: "Corre.",
    prerequisites: "NEX 15%",
    rules: ["Uma vez por cena."],
  },
  condition: { group: "mental", duration: "3 rodadas", description: "Treme." },
  origin: {
    description: "Zelava.",
    grants: [
      { kind: "skill-trained", skill: "luta" },
      { kind: "skill-trained", skill: "crime" },
      { kind: "skill-trained", skill: "artes" },
      { kind: "power", powerId: "poder-x" },
      { kind: "item", itemId: "chave" },
    ],
  },
  class: {
    tagline: "Vigia.",
    paragraphs: ["Vê longe.", "Dorme pouco."],
    progression: "nex",
    pv: vital,
    pe: vital,
    san: { ...vital, attribute: null },
    pd: vital,
    skills: { trained: ["luta"], choices: [], freeBase: 2, freeUsesIntellect: true },
    proficiencies: ["armas_simples"],
    abilities: [{ name: "Olhar", description: "Vê.", rules: ["Uma vez."] }],
    nexTable: [{ nex_percentual: 5, habilidades: ["Olhar"], extra: 1 }],
  },
  trail: {
    classId: "combatente",
    description: "Caminho.",
    abilities: [{ name: "Passo", description: "Anda.", nex: 10, rules: ["Uma vez."] }],
  },
  upgrade: { type: "maldicao", target: "protecao", element: "morte", description: "Pesa." },
};

const KINDS = Object.keys(SAVED) as HomebrewKind[];

const entryOf = (kind: HomebrewKind, extra: Partial<CatalogEntry> = {}): CatalogEntry => ({
  id: "e1",
  kind,
  slug: "e1",
  name: "Antiga",
  source: "campanha",
  ownerId: null,
  campaignId: "c1",
  draft: false,
  data: { ...SAVED[kind], outroCampo: "guardado" },
  ...extra,
});

const partOf = (kind: HomebrewKind, key: string) =>
  partsOf(kind, { resource: null, classes: CLASSES }).find((part) => part.key === key) as Part;

describe("carta guiada do homebrew", () => {
  it.each(KINDS)("%s volta igual depois de abrir e salvar", (kind) => {
    const entry = entryOf(kind);
    const draft = homebrewData(startingValues(kind, homebrewValues(entry)));
    expect(draft).toEqual({ kind, name: "Antiga", data: entry.data, draft: false });
  });

  it.each(KINDS)("em %s, responder uma parte só muda a parte respondida", (kind) => {
    const values = startingValues(kind, homebrewValues(entryOf(kind)));
    for (const part of partsOf(kind, { resource: null, classes: CLASSES })) {
      const option = part.options.at(-1)?.value ?? "";
      const answered = part.write(values, option);
      expect(part.read(answered)).toBe(option);
      const { data } = homebrewData(answered);
      expect(Object.keys(data).sort()).toEqual(Object.keys(entryOf(kind).data).sort());
      expect(data.outroCampo).toBe("guardado");
    }
  });

  it("aceita dano e crítico escritos à mão e recusa o que não entende", () => {
    const damage = partOf("weapon", "damage").typed;
    expect(damage?.read("3d8+2")).toBe("3d8+2");
    expect(damage?.read("abc")).toBeNull();
    const critical = partOf("weapon", "critical");
    expect(critical.write({}, critical.typed?.read("19/x3") ?? "")).toEqual({
      critical: "19",
      multiplier: "3",
    });
    expect(critical.typed?.read("dezenove")).toBeNull();
  });

  it("grava o custo só com o número", () => {
    const cost = partOf("power", "cost").typed;
    expect(cost?.read("4 PE")).toBe("4");
    expect(cost?.read("4 por rodada")).toBe("4 por rodada");
  });

  it("a classe pergunta só os pontos que a campanha usa", () => {
    const labels = (resource: "pe-san" | "pd" | null) =>
      partsOf("class", { resource, classes: CLASSES }).map((part) => part.label);
    expect(labels("pe-san")).toEqual(["PV", "PE", "SAN"]);
    expect(labels("pd")).toEqual(["PV", "PD"]);
    expect(labels(null)).toEqual(["PV", "PE", "SAN", "PD"]);
  });

  it.each([
    ["ritual", "Novo ritual"],
    ["class", "Nova classe"],
  ] as const)("guarda o passo de %s só enquanto é rascunho", (kind, name) => {
    const started = { ...firstValues(kind), step: "2" };
    const draft = homebrewData(started);
    expect(draft).toMatchObject({ name, draft: true, data: { step: 2 } });
    const reopened = homebrewValues(entryOf(kind, { ...draft, draft: true }));
    expect(reopened).toMatchObject({ name: "", step: "2" });
    const done = homebrewData({ ...reopened, step: "" });
    expect(done.draft).toBe(false);
    expect(done.data).not.toHaveProperty("step");
  });
});
