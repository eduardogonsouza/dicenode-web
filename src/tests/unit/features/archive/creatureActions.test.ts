import { describe, expect, it } from "vitest";
import { resolveAttacks } from "@/utils/archive/creatureData";

describe("creature actions written in the rich editor", () => {
  it("rolls the same attacks as the plain text", () => {
    const plain = resolveAttacks({}, "Garras. +12 (2d6+4 corte).");
    const rich = resolveAttacks(
      {},
      JSON.stringify([
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Garras.", styles: { bold: true } },
            { type: "text", text: " +12 (2d6+4 corte).", styles: {} },
          ],
        },
      ]),
    );
    expect(plain.attacks.length).toBeGreaterThan(0);
    expect(rich).toEqual(plain);
  });
});
