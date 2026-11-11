import { describe, expect, it } from "vitest";
import { pushRecent, searchStamps, stampIcons, stampLabel } from "./catalog";

const icons = stampIcons(["x", "bomb", "skull", "sword", "file-text", "a-b"]);

describe("searchStamps", () => {
  it("acha pelo nome em português", () => {
    expect(searchStamps(icons, "bomba")).toEqual(["bomb"]);
    expect(searchStamps(icons, "caveira")).toEqual(["skull"]);
    expect(searchStamps(icons, "papel")).toEqual(["file-text"]);
  });

  it("acha pelo nome em inglês", () => {
    expect(searchStamps(icons, "sword")).toEqual(["sword"]);
  });

  it("sem busca mostra os comuns que existem", () => {
    expect(searchStamps(icons, "")).toEqual(["x", "bomb", "skull", "file-text", "sword"]);
  });
});

describe("pushRecent", () => {
  it("põe na frente, sem repetir, e guarda cinco", () => {
    expect(pushRecent(["x", "check", "skull", "bomb", "flag"], "skull")).toEqual([
      "skull",
      "x",
      "check",
      "bomb",
      "flag",
    ]);
    expect(pushRecent(["a", "b", "c", "d", "e"], "f")).toEqual(["f", "a", "b", "c", "d"]);
  });
});

describe("stampLabel", () => {
  it("usa a primeira palavra em português", () => {
    expect(stampLabel("bomb")).toBe("Bomba");
    expect(stampLabel("a-b")).toBe("A b");
  });
});
