import { describe, expect, it } from "vitest";
import { searchStamps, stampIcons } from "@/utils/tabletop/stamps/catalog";

const icons = stampIcons([
  "x",
  "bomb",
  "skull",
  "sword",
  "file-text",
  "a-b",
  "gi-coffin",
  "gi-gift",
]);

describe("searchStamps", () => {
  it("acha pelo nome em português", () => {
    expect(searchStamps(icons, "bomba")).toEqual(["bomb"]);
    expect(searchStamps(icons, "caveira")).toEqual(["skull"]);
    expect(searchStamps(icons, "papel")).toEqual(["file-text"]);
    expect(searchStamps(icons, "caixão")).toEqual(["gi-coffin"]);
  });
});
