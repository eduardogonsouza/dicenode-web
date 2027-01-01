import { describe, expect, it } from "vitest";
import type { FantasySheet } from "@/types/fantasy";
import type { CatalogEntry } from "@/types/ordem";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { fitsEntry, receiveEntry, undoReceived } from "@/utils/systems/receive";
import { newSystemSheet } from "@/utils/systems/sheets";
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

function accepted<T>(given: { ok: true; data: T } | { ok: false; reason: string }): T {
  if (!given.ok) throw new Error(given.reason);
  return given.data;
}

describe.skipIf(survivalBook.length === 0)("livro de Zumbi na ficha", () => {
  const give = (kind: string, slug: string, sheet = newSurvivalSheet()) =>
    receiveSurvival(sheet, found(survivalBook, kind, slug));

  it("toda entrada do livro entra numa ficha nova e sai ao desfazer", () => {
    expect(survivalBook).toHaveLength(119);
    const blank = newSystemSheet("sobrevivencia-zumbi");
    for (const item of survivalBook) {
      const after = accepted(
        receiveEntry("sobrevivencia-zumbi", blank, item, "sobrevivencia-zumbi"),
      );
      expect(undoReceived(after, blank, after), item.slug).toEqual(blank);
    }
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
});

describe.skipIf(fantasyBook.length === 0)("livro de Fantasia na ficha", () => {
  it("tudo entra numa ficha nova, menos monstro, e desfazer tira só o que entrou", () => {
    const counts = { weapon: 38, item: 375, condition: 15 };
    for (const [kind, count] of Object.entries(counts)) {
      expect(fantasyBook.filter((item) => item.kind === kind)).toHaveLength(count);
    }
    const blank = newSystemSheet("fantasia-5e");
    const undoneKinds = new Set<string>();
    for (const item of fantasyBook) {
      const given = receiveEntry("fantasia-5e", blank, item, "fantasia-5e");
      expect(given.ok, `${item.kind} ${item.slug}`).toBe(item.kind !== "monster");
      if (!given.ok || undoneKinds.has(item.kind)) continue;
      undoneKinds.add(item.kind);
      expect(undoReceived(given.data, blank, given.data), item.slug).toEqual(blank);
    }

    const before = normalizeFantasySheet({
      klass: "Curandeira",
      hitDice: { size: 6, spent: 0 },
      items: [{ id: "corda", name: "Corda" }],
    }).data;
    const cleric = found(fantasyBook, "class", "clerigo");
    const after = accepted(
      receiveEntry("fantasia-5e", before, cleric, "fantasia-5e"),
    ) as FantasySheet;
    const later = {
      ...after,
      notes: "Escrito depois",
      items: [],
      hitDice: { ...after.hitDice, spent: 1 },
    };
    expect(undoReceived(later, before, after)).toEqual({
      ...before,
      notes: "Escrito depois",
      items: [],
      hitDice: { size: 6, spent: 1 },
    });
  });
});

describe("homebrew na ficha", () => {
  it("texto formatado chega como texto comum na ficha, e o que já foi salvo volta a ser", () => {
    const doc = JSON.stringify([
      { type: "paragraph", content: [{ type: "text", text: "Pesada e barulhenta.", styles: {} }] },
    ]);
    const item = entryOf("item", { name: "Marreta", data: { text: doc, description: doc } });
    for (const [from, to] of [
      ["sobrevivencia-zumbi", "sobrevivencia-zumbi"],
      ["fantasia-5e", "fantasia-5e"],
      ["ordem-paranormal", "livre"],
    ] as const) {
      const sheet = JSON.stringify(accepted(receiveEntry(to, {}, item, from)));
      expect(sheet, to).toContain("Pesada e barulhenta.");
      expect(sheet, to).not.toContain("paragraph");
    }

    const paragraph = (id: string, text: string) => ({
      id,
      type: "paragraph",
      props: { textAlignment: "left" },
      content: [{ type: "text", text, styles: {} }],
      children: [],
    });
    const saved = JSON.stringify([paragraph("a", 'Diz "fogo".'), paragraph("b", "Queima tudo.")]);
    const readBack = (text: string) => {
      const listed = { id: "x", name: "Chama", text };
      const sheet = { v: 1, items: [listed], features: [listed], spells: [listed] };
      const { items, features, spells } = normalizeFantasySheet(sheet).data;
      return [items, features, spells].map(([first]) => first?.text);
    };
    const cut = saved.slice(0, saved.indexOf(" tudo."));
    expect(readBack(saved)).toEqual(Array(3).fill('Diz "fogo".\nQueima tudo.'));
    expect(readBack(cut)).toEqual(Array(3).fill('Diz "fogo".\nQueima'));
    expect(readBack(`${cut}\\u00`)).toEqual(Array(3).fill('Diz "fogo".\nQueima'));
    expect(readBack(`${cut}\n`)).toEqual(Array(3).fill('Diz "fogo".\nQueima'));
    expect(readBack("[1d6] de fogo")).toEqual(Array(3).fill("[1d6] de fogo"));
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
});
