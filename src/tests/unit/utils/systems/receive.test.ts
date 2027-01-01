import { describe, expect, it, test } from "vitest";
import type { CatalogEntry } from "@/types/ordem";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import { receiveFantasy } from "@/utils/systems/fantasy/receive";
import { newFantasySheet, normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { receiveFree } from "@/utils/systems/free/receive";
import { newFreeSheet } from "@/utils/systems/free/schema";
import { canReceive, fitsEntry, receiveEntry } from "@/utils/systems/receive";
import { receiveSurvival } from "@/utils/systems/survival/receive";
import { newSurvivalSheet } from "@/utils/systems/survival/schema";
import type { SystemSlug } from "@/utils/systems/systems";

type Written = Pick<CatalogEntry, "slug" | "name" | "data">;

const files = import.meta.glob<Written[]>(
  "../../../../../../dicenode-api/database/content/{sobrevivencia-zumbi,fantasia-5e}/*.json",
  { eager: true, import: "default" },
);

const entryOf = (kind: string, written: Partial<Written>, campaignId: string | null = null) => ({
  id: `${kind}-${written.slug ?? "novo"}`,
  kind,
  slug: "novo",
  name: "Sem nome",
  source: "DiceNode",
  ownerId: null,
  campaignId,
  draft: false,
  data: {},
  ...written,
});

const bookOf = (system: string) =>
  Object.entries(files)
    .filter(([path, entries]) => path.includes(`/${system}/`) && Array.isArray(entries))
    .flatMap(([path, entries]) =>
      entries
        .filter(({ slug }) => slug)
        .map((item) => entryOf(path.replace(/^.*\/|\.json$/g, ""), item)),
    );

const survivalBook = bookOf("sobrevivencia-zumbi");
const fantasyBook = bookOf("fantasia-5e");
const found = (book: CatalogEntry[], kind: string, slug: string) =>
  book.find((item) => item.kind === kind && item.slug === slug)!;
const withAbilities = (forca: number, des: number) =>
  normalizeFantasySheet({ ...newFantasySheet(), abilities: { for: forca, des } }).data;

function accepted<T>(given: { ok: true; data: T } | { ok: false; reason: string }): T {
  if (!given.ok) throw new Error(given.reason);
  return given.data;
}

describe.skipIf(survivalBook.length === 0)("livro de Zumbi na ficha", () => {
  const give = (kind: string, slug: string, sheet = newSurvivalSheet()) =>
    receiveSurvival(sheet, found(survivalBook, kind, slug));

  it("toda entrada do livro entra numa ficha nova", () => {
    expect(survivalBook).toHaveLength(119);
    for (const item of survivalBook) {
      const given = receiveEntry("sobrevivencia-zumbi", {}, item, "sobrevivencia-zumbi");
      expect(given.ok, item.slug).toBe(true);
    }
  });

  it("o machado vira arma com os números do livro", () => {
    const { skill, bonus, damage, range } = found(survivalBook, "weapon", "machado").data;
    const [weapon] = accepted(give("weapon", "machado")).weapons;
    expect(weapon).toMatchObject({ name: "Machado", skill, bonus, damage, range });
    expect(weapon?.text).toBeTruthy();
  });

  it("ferimento vira condição, pelo nome", () => {
    expect(accepted(give("injury", "pulmao-perfurado")).conditions).toEqual(["Pulmão perfurado"]);
  });

  it("o arquétipo troca o campo e cria um talento por habilidade", () => {
    const { archetype, talents } = accepted(give("class", "andarilho"));
    expect(archetype).toBe("andarilho");
    expect(talents.map(({ name }) => name)).toEqual(["Sempre acha", "Dorme em qualquer canto"]);
  });

  it("recusa ficha cheia e condição repetida, sem mexer na ficha", () => {
    const weapon = { id: "", name: "Faca", skill: "briga" as const, bonus: 1, damage: 1 };
    const weapons = Array.from({ length: 20 }, (_, index) => ({
      ...weapon,
      id: `a${index}`,
      range: "",
      text: "",
    }));
    const full = { ...newSurvivalSheet(), weapons };
    const copy = structuredClone(full);
    expect(give("weapon", "machado", full)).toEqual({
      ok: false,
      reason: "A ficha guarda até 20 armas",
    });
    expect(full).toEqual(copy);
    const hurt = { ...newSurvivalSheet(), conditions: ["pulmão perfurado"] };
    expect(give("injury", "pulmao-perfurado", hurt)).toEqual({
      ok: false,
      reason: "Essa condição já está na ficha",
    });
  });

  it("talento repete, arquétipo não", () => {
    const once = accepted(give("feat", "arma-de-estimacao"));
    expect(accepted(give("feat", "arma-de-estimacao", once)).talents).toHaveLength(2);
    const walker = accepted(give("class", "andarilho"));
    expect(give("class", "andarilho", walker)).toMatchObject({ ok: false });
  });
});

describe.skipIf(fantasyBook.length === 0)("livro de Fantasia na ficha", () => {
  const give = (kind: string, slug: string, sheet = newFantasySheet()) =>
    receiveFantasy(sheet, found(fantasyBook, kind, slug));

  it("tudo entra numa ficha nova, menos monstro", () => {
    const counts = { weapon: 38, item: 375, condition: 15 };
    for (const [kind, count] of Object.entries(counts)) {
      expect(fantasyBook.filter((item) => item.kind === kind)).toHaveLength(count);
    }
    for (const item of fantasyBook) {
      const given = receiveEntry("fantasia-5e", {}, item, "fantasia-5e");
      expect(given.ok, `${item.kind} ${item.slug}`).toBe(item.kind !== "monster");
    }
  });

  it("arma com Acuidade usa o maior entre Força e Destreza", () => {
    for (const sheet of [withAbilities(10, 16), withAbilities(16, 10)]) {
      const { attacks, items } = accepted(give("weapon", "adaga", sheet));
      expect(attacks[0]).toMatchObject({ bonus: 5, damage: "1d4+3", damageType: "perfurante" });
      expect(items[0]).toMatchObject({ name: "Adaga", quantity: 1 });
    }
  });

  it("arma à distância usa Destreza mesmo com Força maior", () => {
    const { attacks } = accepted(give("weapon", "arco-longo", withAbilities(18, 12)));
    expect(attacks[0]).toMatchObject({ bonus: 3, damage: "1d8+1" });
  });

  it("dano sem dado fica escrito, sem botão que não rola", () => {
    const { attacks } = accepted(give("weapon", "zarabatana", withAbilities(10, 16)));
    expect(attacks[0]).toMatchObject({ damage: "", damageType: "4 perfurante" });
  });

  it("recusa magia repetida, ficha cheia e monstro", () => {
    const spell = fantasyBook.find(({ kind }) => kind === "spell")!;
    const once = accepted(receiveFantasy(newFantasySheet(), spell));
    const copy = structuredClone(once);
    expect(receiveFantasy(once, spell)).toEqual({
      ok: false,
      reason: "Essa magia já está na ficha",
    });
    expect(once).toEqual(copy);
    const item = { id: "", name: "Corda", quantity: 1, text: "" };
    const items = Array.from({ length: 100 }, (_, index) => ({ ...item, id: `i${index}` }));
    expect(give("weapon", "adaga", { ...newFantasySheet(), items })).toEqual({
      ok: false,
      reason: "A ficha guarda até 100 itens",
    });
    const monster = fantasyBook.find(({ kind }) => kind === "monster")!;
    expect(receiveFantasy(newFantasySheet(), monster)).toEqual({
      ok: false,
      reason: "Isso não entra direto numa ficha",
    });
  });

  it("talento que pode repetir entra duas vezes, e os outros não", () => {
    const feats = fantasyBook.filter(({ kind }) => kind === "feat");
    for (const feat of feats) {
      const once = accepted(receiveFantasy(newFantasySheet(), feat));
      expect(receiveFantasy(once, feat).ok, feat.slug).toBe(feat.data.repeatable);
    }
  });
});

describe("homebrew na ficha", () => {
  it.each([
    ["sobrevivencia-zumbi", "sobrevivencia-zumbi", newSurvivalSheet],
    ["fantasia-5e", "fantasia-5e", newFantasySheet],
    ["ordem-paranormal", "livre", newFreeSheet],
  ] as const)("texto formatado de %s chega como texto comum em %s", (from, to, newSheet) => {
    const doc = JSON.stringify([
      { type: "paragraph", content: [{ type: "text", text: "Pesada e barulhenta.", styles: {} }] },
    ]);
    const item = entryOf("item", { name: "Marreta", data: { text: doc, description: doc } });
    const sheet = JSON.stringify(accepted(receiveEntry(to, newSheet(), item, from)));
    expect(sheet).toContain("Pesada e barulhenta.");
    expect(sheet).not.toContain("paragraph");
  });

  it("só com nome entra em qualquer sistema e não quebra", () => {
    for (const system of Object.keys(BREWS) as SystemSlug[]) {
      if (system === "ordem-paranormal") continue;
      for (const brew of BREWS[system].brews) {
        for (const data of [{}, brew.write({ name: "Eco" }).data]) {
          const given = receiveEntry(system, {}, entryOf(brew.kind, { name: "Eco", data }), system);
          expect(given.ok, `${system} ${brew.kind}`).toBe(true);
          expect(JSON.stringify(given), `${system} ${brew.kind}`).toContain("Eco");
        }
      }
    }
  });

  it("subclasse entra até o nível da ficha", () => {
    const features = [1, 3, 20].map((level) => ({
      level,
      name: `Lição ${level}`,
      text: "Aprende.",
    }));
    const entry = entryOf("subclass", { name: "Maré", data: { features, description: "Água." } });
    const sheet = { ...newFantasySheet(), level: 3 };
    expect(accepted(receiveFantasy(sheet, entry)).features.map(({ name }) => name)).toEqual([
      "Subclasse: Maré",
      "Lição 1",
      "Lição 3",
    ]);
  });
});

describe("ficha Livre", () => {
  const ship = entryOf("custom", {
    name: "Estrela Partida",
    data: {
      type: "Nave",
      description: "Leva seis pessoas.",
      numbers: [{ label: "Casco", value: 12 }],
      rolls: [{ label: "Canhão", dice: "2d6+1" }],
    },
  });

  it("guarda os números no texto e a rolagem à parte", () => {
    const [item] = accepted(receiveFree(newFreeSheet(), ship, "livre")).items;
    expect(item?.text.split("\n")).toEqual(
      expect.arrayContaining(["O que é: Nave", "Casco: 12", "Leva seis pessoas."]),
    );
    expect(item).toMatchObject({
      name: "Estrela Partida",
      rolls: [{ name: "Canhão", dice: "2d6+1" }],
    });
  });

  it("recebe a arma de Zumbi com perícia, bônus e dano escritos", () => {
    const axe = entryOf("weapon", {
      name: "Machado",
      data: { skill: "briga", bonus: 2, damage: 3, range: "Corpo a corpo", description: "Pesa." },
    });
    const [item] = accepted(receiveFree(newFreeSheet(), axe, "sobrevivencia-zumbi")).items;
    expect(item?.text.split("\n")).toEqual(
      expect.arrayContaining(["Perícia: Briga", "Bônus: 2", "Dano: 3", "Pesa."]),
    );
  });

  it("recebe o ritual de Ordem com a descrição", () => {
    const ritual = entryOf("ritual", {
      name: "Eco",
      data: { circle: 1, element: "medo", description: "Repete o último som." },
    });
    const [item] = accepted(receiveFree(newFreeSheet(), ritual, "ordem-paranormal")).items;
    expect(item?.name).toBe("Eco");
    expect(item?.text).toContain("Repete o último som.");
  });

  it("repete item e recusa a lista cheia", () => {
    const once = accepted(receiveFree(newFreeSheet(), ship, "livre"));
    const twice = accepted(receiveFree(once, ship, "livre"));
    expect(twice.items).toHaveLength(2);
    const items = Array.from({ length: 100 }, (_, index) => ({
      ...once.items[0]!,
      id: `i${index}`,
    }));
    expect(receiveFree({ ...once, items }, ship, "livre")).toEqual({
      ok: false,
      reason: "A ficha guarda até 100 itens",
    });
  });
});

describe("qual ficha serve", () => {
  const inCampaign = (system: string, campaignId: string | null) => ({ system, campaignId });
  const systems = new Map([
    ["a", "sobrevivencia-zumbi"],
    ["b", "sobrevivencia-zumbi"],
    ["c", "fantasia-5e"],
  ]);
  const fits = (sheet: { system: string; campaignId: string | null }, entry: CatalogEntry) =>
    fitsEntry(sheet, entry, "sobrevivencia-zumbi", (id) => systems.get(id));

  it("homebrew só serve na campanha dele", () => {
    const own = entryOf("weapon", {}, "a");
    expect(fits(inCampaign("sobrevivencia-zumbi", "a"), own)).toBe(true);
    expect(fits(inCampaign("livre", "a"), own)).toBe(true);
    expect(fits(inCampaign("sobrevivencia-zumbi", "b"), own)).toBe(false);
    expect(fits(inCampaign("sobrevivencia-zumbi", null), own)).toBe(false);
  });

  it("o livro serve para o mesmo sistema e para a ficha Livre da campanha", () => {
    const book = entryOf("weapon", {});
    expect(fits(inCampaign("sobrevivencia-zumbi", "b"), book)).toBe(true);
    expect(fits(inCampaign("sobrevivencia-zumbi", null), book)).toBe(true);
    expect(fits(inCampaign("fantasia-5e", "c"), book)).toBe(false);
    expect(fits(inCampaign("livre", "b"), book)).toBe(true);
    expect(fits(inCampaign("livre", "c"), book)).toBe(false);
    expect(fits(inCampaign("livre", null), book)).toBe(false);
  });

  it("cada sistema diz o que recebe", () => {
    expect(canReceive("fantasia-5e", "monster")).toBe(false);
    expect(canReceive("livre", "monster")).toBe(false);
    expect(canReceive("ordem-paranormal", "origin")).toBe(false);
    expect(canReceive("livre", "origin")).toBe(true);
  });

  it("recusa ficha de versão mais nova", () => {
    expect(receiveEntry("livre", { v: 9 }, entryOf("custom", {}), "livre")).toEqual({
      ok: false,
      reason: "Esta ficha é de uma versão mais nova do site",
    });
  });
});

test("a ficha recebida já sai na versão certa", () => {
  const talent = entryOf("feat", { name: "Mão firme" });
  const given = receiveEntry("sobrevivencia-zumbi", {}, talent, "sobrevivencia-zumbi");
  expect(accepted(given).v).toBe(2);
});
