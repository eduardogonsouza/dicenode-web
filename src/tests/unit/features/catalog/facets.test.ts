import { describe, expect, it } from "vitest";
import { passesFacets, withToggled, type Facet } from "@/utils/catalog/facets";

interface Item {
  el: string | null;
  circle: string;
}

const items: Item[] = [
  { el: "sangue", circle: "1" },
  { el: "morte", circle: "1" },
  { el: "morte", circle: "2" },
  { el: null, circle: "1" },
];

const element: Facet<Item> = {
  key: "el",
  valueOf: (item) => item.el,
  labelOf: (value) => value.toUpperCase(),
};
const circle: Facet<Item> = {
  key: "circle",
  valueOf: (item) => item.circle,
  labelOf: (value) => value,
};
const facets = [element, circle];

describe("passesFacets", () => {
  it("narrows across groups", () => {
    const selection = { el: ["morte"], circle: ["1"] };
    expect(items.filter((item) => passesFacets(item, facets, selection))).toEqual([items[1]]);
  });
});

describe("filters in the address", () => {
  it("toggles one value and keeps the other parameters", () => {
    const params = new URLSearchParams("q=luz&custo=2&el=morte");
    expect(withToggled(params, "el", "sangue").toString()).toBe("q=luz&custo=2&el=morte%2Csangue");
    expect(withToggled(params, "el", "morte").toString()).toBe("q=luz&custo=2");
    expect(params.toString()).toBe("q=luz&custo=2&el=morte");
  });
});
