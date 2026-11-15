import { describe, expect, it } from "vitest";
import type { CatalogEntry } from "@/types/ordem";
import {
  emptyTitle,
  firstValues,
  newEntryName,
  withArticle,
} from "@/utils/campaigns/homebrew/newEntry";

const faca = {
  id: "faca",
  kind: "weapon",
  slug: "faca",
  name: "Faca",
  source: "livro",
  ownerId: null,
  campaignId: null,
  data: { damage: "1d4", damageType: "corte" },
} as CatalogEntry;

describe("newEntry", () => {
  it("names a new entry with the right gender", () => {
    expect(newEntryName("weapon")).toBe("Nova arma");
    expect(newEntryName("power")).toBe("Novo poder");
    expect(newEntryName("trail")).toBe("Nova trilha");
  });

  it("says a kind has nothing yet", () => {
    expect(emptyTitle("condition")).toBe("Nenhuma condição nesta campanha");
    expect(emptyTitle("ritual")).toBe("Nenhum ritual nesta campanha");
    expect(withArticle("weapon")).toBe("uma arma");
    expect(withArticle("power")).toBe("um poder");
  });

  it("starts from scratch or from a book entry", () => {
    expect(firstValues("weapon").name).toBe("Nova arma");
    expect(firstValues("weapon", faca)).toMatchObject({ name: "Faca", damage: "1d4" });
  });
});
