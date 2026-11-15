import { describe, expect, it } from "vitest";
import { buildOrdemCatalog } from "@/utils/ordem/catalog";
import type { CatalogEntry } from "@/types/ordem";
import { homebrewData, homebrewKindOf, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";

function entry(kind: string, name: string, data: Record<string, unknown>): CatalogEntry {
  return { id: "e1", kind, slug: "e1", name, source: "campanha", data } as CatalogEntry;
}

describe("homebrewKindOf", () => {
  it("maps catalog kinds to homebrew kinds", () => {
    expect(homebrewKindOf("weapon")).toBe("weapon");
    expect(homebrewKindOf("origin")).toBe("origin");
    expect(homebrewKindOf("patente")).toBeNull();
  });
});

describe("homebrew", () => {
  it("writes a ritual the catalog reads back", () => {
    const draft = homebrewData({
      variant: "ritual",
      name: " Eco ",
      circle: "2",
      element: "medo",
      execution: "Padrão",
      description: "Repete o último som.",
      imageAssetId: "img-1",
    });
    expect(draft).toMatchObject({ kind: "ritual", name: "Eco" });
    const ritual = buildOrdemCatalog([entry("ritual", draft.name, draft.data)]).rituals[0];
    expect(ritual).toMatchObject({ circle: 2, element: "medo", imageAssetId: "img-1" });
    expect(homebrewValues(entry("ritual", draft.name, draft.data))).toMatchObject({
      variant: "ritual",
      circle: "2",
    });
  });

  it("makes powers general and items keep their kind", () => {
    expect(homebrewData({ variant: "power", name: "Faro", description: "x" }).data).toMatchObject({
      classId: "todas",
    });
    const vest = homebrewData({ variant: "protecao", name: "Colete", defense: "5", slots: "2" });
    expect(vest.kind).toBe("item");
    const item = buildOrdemCatalog([entry("item", vest.name, vest.data)]).items[0];
    expect(item).toMatchObject({ itemKind: "protecao", defense: 5, slots: 2 });
    expect(homebrewValues(entry("item", vest.name, vest.data)).variant).toBe("protecao");
  });
});
