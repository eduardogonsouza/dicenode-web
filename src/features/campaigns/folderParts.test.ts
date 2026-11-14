import { describe, expect, it } from "vitest";
import { partsFor, resolvePart } from "./folderParts";

describe("folder parts", () => {
  it("gives each role its own tabs", () => {
    expect(partsFor(false).map(({ part }) => part)).toEqual([
      "meu-agente",
      "mesa",
      "grupo",
      "homebrew",
    ]);
    expect(partsFor(true).map(({ part }) => part)).toEqual([
      "mesa",
      "agentes",
      "bestiario",
      "homebrew",
      "membros",
    ]);
  });

  it("falls back to the first tab of the role", () => {
    expect(resolvePart(false, "bestiario")).toBe("meu-agente");
    expect(resolvePart(true, undefined)).toBe("mesa");
    expect(resolvePart(true, "homebrew")).toBe("homebrew");
  });
});
