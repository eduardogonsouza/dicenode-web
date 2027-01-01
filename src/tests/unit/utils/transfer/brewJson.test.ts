import { describe, expect, it } from "vitest";
import { writeBrew } from "@/utils/transfer/brewJson";
import { writeHomebrew } from "@/utils/transfer/homebrew";
import { catalog, entry } from "./bookCatalog";

const ORDEM = "ordem-paranormal";

describe("homebrew dos quatro sistemas em JSON", () => {
  it("escreve Ordem igual a antes", () => {
    const weapon = entry("weapon", "foice", "Foice", { damage: "1d10" });
    expect(JSON.stringify(writeBrew(ORDEM, weapon, catalog))).toBe(
      JSON.stringify(writeHomebrew(weapon, catalog)),
    );
  });
});
