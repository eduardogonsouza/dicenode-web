import { describe, expect, it } from "vitest";
import { searchBy } from "./search";

const items = [
  { name: "Ação de Combate", group: "Regras" },
  { name: "Zumbi de Sangue", group: "Sangue" },
  { name: "Espectro", group: "Morte" },
];

describe("searchBy", () => {
  it("keeps the order when there is nothing to look for", () => {
    expect(searchBy(items, "  ", ["name"])).toEqual(items);
  });

  it("ignores accents and case and needs every word", () => {
    expect(searchBy(items, "acao", ["name"]).map((item) => item.name)).toEqual(["Ação de Combate"]);
    expect(searchBy(items, "sangue zumbi", ["name", "group"]).map((item) => item.name)).toEqual([
      "Zumbi de Sangue",
    ]);
    expect(searchBy(items, "zumbi morte", ["name", "group"])).toEqual([]);
  });

  it("does not match scattered letters", () => {
    expect(searchBy(items, "zsg", ["name"])).toEqual([]);
  });
});
