import { describe, expect, it } from "vitest";
import type { CatalogEntry } from "@/types/ordem";
import { BREWS } from "@/utils/campaigns/homebrew/brews";
import { fitsEntry, receiveEntry } from "@/utils/systems/receive";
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

  it("toda entrada do livro entra numa ficha nova", () => {
    expect(survivalBook).toHaveLength(119);
    for (const item of survivalBook) {
      const given = receiveEntry("sobrevivencia-zumbi", {}, item, "sobrevivencia-zumbi");
      expect(given.ok, item.slug).toBe(true);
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
});

describe("homebrew na ficha", () => {
  it("texto formatado chega como texto comum na ficha", () => {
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
