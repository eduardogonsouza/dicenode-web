import { describe, expect, it } from "vitest";
import { exportFileName } from "./documentFiles";

describe("exported file names", () => {
  it("turns the table title into a safe file name", () => {
    expect(exportFileName("Caso 07 · Mansão Abandonada")).toBe(
      "caso-07-mansao-abandonada.dicenode.json",
    );
    expect(exportFileName("  ")).toBe("mesa.dicenode.json");
  });
});
