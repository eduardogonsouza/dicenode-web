import { describe, expect, it } from "vitest";
import { brewAt, brewOf, brewsOf, homebrewPath } from "@/utils/campaigns/homebrew/brews";
import type { Brew } from "@/utils/campaigns/homebrew/brews/brew";
import { homebrewData } from "@/utils/campaigns/homebrew/homebrew";
import { startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { GUIDE_KINDS } from "@/utils/campaigns/homebrew/questions";
import { campaignIdeas } from "@/utils/campaigns/homebrew/ideas";
import {
  bookBackgroundSchema,
  bookClassSchema,
  bookFeatSchema,
  bookSpeciesSchema,
  bookSpellSchema,
  classFeatures,
} from "@/utils/systems/fantasy/book";
import { SURVIVAL_SKILLS } from "@/utils/systems/survival/texts";
import type { CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewDraft } from "@/types/ordem";

const ORDEM = "ordem-paranormal";

const entryOf = ({ kind, name, draft, data }: HomebrewDraft): CatalogEntry => ({
  id: "e1",
  slug: "e1",
  source: "campanha",
  ownerId: null,
  campaignId: "c1",
  kind,
  name,
  draft,
  data,
});

const kindsOf = (system: string) => brewsOf(system)?.brews.map(({ kind }) => kind);

const brewIn = (system: string, kind: string) => brewOf(system, kind) as Brew;

describe("homebrew de Ordem dentro da tabela dos sistemas", () => {
  it("mantém os 9 tipos na ordem da janela", () => {
    expect(kindsOf(ORDEM)).toEqual(GUIDE_KINDS);
  });

  it.each(GUIDE_KINDS)("%s grava e lê o mesmo que antes", (kind) => {
    const brew = brewIn(ORDEM, kind);
    const values = { ...startingValues(kind, {}), name: "Do teste" };
    const draft = homebrewData(values);
    expect(brew.write({ ...brew.start({}), name: "Do teste" })).toEqual(draft);
    expect(brew.write(brew.start(brew.read(entryOf(draft))))).toEqual(draft);
  });

  it("acha pelo endereço e pelo nome antigo do sistema, e só o que é de Ordem", () => {
    expect(brewAt("ordem", "rituais")?.kind).toBe("ritual");
    expect(brewOf(ORDEM, "spell")).toBeNull();
    expect(brewsOf("sistema-de-amanha")).toBeNull();
    expect(homebrewPath(ORDEM, "ritual", "c1", "vela")).toBe("/homebrew/rituais/vela?campanha=c1");
  });
});

const NEW_SYSTEMS = {
  "fantasia-5e": [
    "weapon",
    "item",
    "upgrade",
    "feat",
    "spell",
    "species",
    "background",
    "class",
    "subclass",
    "condition",
  ],
  "sobrevivencia-zumbi": [
    "weapon",
    "item",
    "upgrade",
    "feat",
    "background",
    "class",
    "trail",
    "condition",
    "injury",
  ],
  livre: ["custom", "condition"],
};

const NEW_BREWS = Object.keys(NEW_SYSTEMS).flatMap((system) =>
  (brewsOf(system)?.brews ?? []).map((brew) => [system, brew.kind, brew] as const),
);

const CONTEXT = { resource: null, classes: [{ value: "Vigia", label: "Vigia" }], ownTypes: [] };

function answered(brew: Brew): CreatedValues {
  const values = brew.fields.reduce<CreatedValues>((all, field) => {
    if (field.type === "rows") {
      const row = Object.fromEntries(
        field.of.map(({ key, type }) => [key, type === "dice" ? "1d6+1" : "3"]),
      );
      return { ...all, [field.key]: JSON.stringify([row, {}]) };
    }
    if (field.type === "flag") return { ...all, [field.key]: "sim" };
    return field.type === "text" || field.type === "long" ? { ...all, [field.key]: "Texto" } : all;
  }, brew.start({}));
  return brew
    .parts(CONTEXT)
    .reduce((all, part) => part.write(all, part.options.at(-1)?.value ?? "Texto"), values);
}

const reopened = (brew: Brew, draft: HomebrewDraft) => brew.start(brew.read(entryOf(draft)));

describe("homebrew dos outros sistemas", () => {
  it.each(Object.entries(NEW_SYSTEMS))("%s tem os seus tipos, na ordem", (system, kinds) => {
    expect(kindsOf(system)).toEqual(kinds);
  });

  it.each(NEW_BREWS)("%s: %s vai e volta igual, vazio e preenchido", (_, kind, brew) => {
    for (const values of [brew.start({}), answered(brew)]) {
      const draft = brew.write({ ...values, name: "Do teste", imageAssetId: "img1" });
      expect(draft).toMatchObject({ kind, name: "Do teste", draft: false });
      expect(brew.write(reopened(brew, draft))).toEqual(draft);
    }
  });

  it.each(NEW_BREWS)("%s: %s guarda o passo e o campo que não conhece", (_, __, brew) => {
    const started = brew.write({ ...brew.start({}), step: "2" });
    expect(started).toMatchObject({ draft: true, data: { step: 2 } });
    const values = reopened(brew, { ...started, data: { ...started.data, outroCampo: "x" } });
    expect(values).toMatchObject({ name: "", step: "2" });
    const { draft, data } = brew.write({ ...values, step: "" });
    expect(draft).toBe(false);
    expect(data).not.toHaveProperty("step");
    expect(data.outroCampo).toBe("x");
  });

  it.each(NEW_BREWS)("%s: %s usa os próprios nomes de JSON sem repetir", (_, __, brew) => {
    const names = brew.fields.map(({ from }) => from);
    expect(new Set(names).size).toBe(names.length);
    expect(brew.fields.some(({ key }) => key === brew.textKey)).toBe(true);
  });
});

describe("Fantasia medieval", () => {
  const FANTASY = "fantasia-5e";

  it.each([
    ["spell", bookSpellSchema],
    ["feat", bookFeatSchema],
    ["species", bookSpeciesSchema],
    ["background", bookBackgroundSchema],
    ["class", bookClassSchema],
  ] as const)("a ficha lê %s, até sem nada preenchido", (kind, schema) => {
    const brew = brewIn(FANTASY, kind);
    for (const values of [brew.start({}), answered(brew)]) {
      expect(schema.safeParse(brew.write(values).data).error).toBeUndefined();
    }
  });

  const classWith = (values: CreatedValues) => {
    const brew = brewIn(FANTASY, "class");
    return bookClassSchema.parse(brew.write(brew.start(values)).data);
  };

  it.each([
    ["completa", 1, [2, 0, 0, 0, 0, 0, 0, 0, 0]],
    ["completa", 20, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
    ["metade", 5, [4, 2, 0, 0, 0, 0, 0, 0, 0]],
    ["pacto", 1, [1, 0, 0, 0, 0, 0, 0, 0, 0]],
    ["pacto", 17, [0, 0, 0, 0, 4, 0, 0, 0, 0]],
    ["nenhuma", 20, [0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ])("a conjuração %s no nível %i dá os espaços certos", (casting, level, slots) => {
    const klass = classWith({ casting, primary: "Sabedoria" });
    expect(klass.slots[level - 1]).toEqual(slots);
    expect(klass.pactSlots).toBe(casting === "pacto");
    expect(klass.spellAbility).toBe(casting === "nenhuma" ? null : "sab");
  });

  it("a cópia da classe guarda a subclasse, a tabela e os usos, e perde o nome em inglês", () => {
    const brew = brewIn(FANTASY, "class");
    const uses = { reset: "long", column: "Fúrias" };
    const feature = { level: 1, name: "Fúria", originalName: "Rage", text: "Bate.", uses };
    const book = {
      ...classWith({}),
      originalName: "Barbarian",
      columns: ["Fúrias"],
      features: [feature],
      subclass: { name: "Trilha", originalName: "Path", features: [feature] },
    };
    const source = entryOf({ kind: "class", name: "Bárbaro", data: book });
    const copy = brew.write(brew.copy(source));
    expect(copy.name).toBe("Bárbaro");
    expect(copy.data).toMatchObject({
      columns: ["Fúrias"],
      features: [{ name: "Fúria", uses }],
      subclass: { name: "Trilha", features: [{ name: "Fúria", uses }] },
    });
    expect(JSON.stringify(copy.data)).not.toMatch(/Rage|Path|Barbarian/);
    const read = bookClassSchema.parse(copy.data);
    expect(classFeatures(read, 1).map(({ name }) => name)).toEqual(["Fúria", "Fúria"]);
    expect(classFeatures({ ...read, subclass: null }, 1)).toHaveLength(1);
  });

  it("uma classe com 20 níveis cheios cabe no limite da API", () => {
    const text = "Uma habilidade com um texto bem comprido, do tamanho de um parágrafo. ".repeat(8);
    const features = Array.from({ length: 40 }, (_, index) => ({
      level: String((index % 20) + 1),
      name: `Habilidade ${index}`,
      text,
    }));
    const klass = classWith({ features: JSON.stringify(features) });
    expect(klass.features).toHaveLength(40);
    expect(new TextEncoder().encode(JSON.stringify(klass)).length).toBeLessThan(65536);
  });
});

describe("Sobrevivência Zumbi", () => {
  const ZOMBIE = "sobrevivencia-zumbi";

  it("a arma grava os números e a perícia como a ficha usa", () => {
    const brew = brewIn(ZOMBIE, "weapon");
    const values = { ...brew.start({}), skill: "pontaria", bonus: "2", damage: "3" };
    expect(brew.write(values).data).toMatchObject({ skill: "pontaria", bonus: 2, damage: 3 });
    expect(Object.keys(SURVIVAL_SKILLS)).toContain(brew.start({}).skill);
  });

  it("não tem magia nem ritual", () => {
    const names = brewsOf(ZOMBIE)?.brews.map(({ singular }) => singular);
    expect(names).not.toContain("Magia");
    expect(names).not.toContain("Ritual");
  });
});

describe("Livre", () => {
  const custom = brewIn("livre", "custom");

  it("mostra o tipo que o mestre escreveu, com até 40 letras", () => {
    expect(custom.nameOf?.({ type: "Nave" })).toBe("Nave");
    expect(custom.nameOf?.({ type: " " })).toBe("Conteúdo");
    const { data } = custom.write({ ...custom.start({}), type: "a".repeat(60) });
    expect(data.type).toBe("a".repeat(40));
  });

  it("não grava rolagem com dado que ninguém entende", () => {
    const rolls = [
      { label: "Tiro", dice: "2d6+1" },
      { label: "Susto", dice: "muitos dados" },
    ];
    const { data } = custom.write({ ...custom.start({}), rolls: JSON.stringify(rolls) });
    expect(data.rolls).toEqual([{ label: "Tiro", dice: "2d6+1" }]);
  });

  it("oferece os tipos que a campanha já usa, sem repetir", () => {
    const [type] = custom.parts({ ...CONTEXT, ownTypes: ["Carta", "nave"] });
    expect(type?.options.map(({ label }) => label)).toEqual([
      "Carta",
      "nave",
      "Feitiço",
      "Item",
      "Poder",
      "Criação",
    ]);
  });
});

describe("ideias por sistema", () => {
  const nobody = { creatures: [], agents: [], campaign: "A Vigília", resource: null };
  const everyone = {
    ...nobody,
    creatures: [{ name: "Vulto $& do Porão", element: "" }],
    agents: [{ name: "Lia Prado", classId: "", resource: "pe-san" as const }],
  };

  it.each(Object.keys(NEW_SYSTEMS))("em %s, toda ideia vira um homebrew de verdade", (system) => {
    const { ideas } = brewsOf(system)!;
    expect(campaignIdeas(nobody, () => 0, [], ideas)).toHaveLength(3);
    const all = ideas(everyone).flatMap((template) => template(() => 0) ?? []);
    expect(all.length).toBe(ideas(everyone).length);
    for (const { kind, name, text, values } of all) {
      const brew = brewIn(system, kind);
      expect(brew.kind).toBe(kind);
      expect(name + text).not.toMatch(/[{}]|Prado/);
      const draft = brew.write(brew.start({ ...values, name, [brew.textKey]: text }));
      expect(draft.data[brew.textKey]).toBe(text);
      const back = reopened(brew, draft);
      for (const [key, value] of Object.entries(values)) expect(back[key]).toBe(value);
    }
  });
});
