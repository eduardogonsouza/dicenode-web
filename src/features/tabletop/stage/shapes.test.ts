import { describe, expect, it } from "vitest";
import { boundsOf, conePoints, initials, rowLabel } from "./shapes";

describe("shapes", () => {
  it("labels grid rows like a spreadsheet", () => {
    expect([0, 1, 25, 26, 27, 51, 52].map(rowLabel)).toEqual([
      "A",
      "B",
      "Z",
      "AA",
      "AB",
      "AZ",
      "BA",
    ]);
  });

  it("takes initials from the first and last word", () => {
    expect(initials("Agatha")).toBe("AG");
    expect(initials("Zumbi de Sangue")).toBe("ZS");
    expect(initials("  ")).toBe("");
  });

  it("normalizes bounds dragged in any direction", () => {
    expect(boundsOf({ x: 10, y: 40 }, { x: 4, y: 20 })).toEqual({
      x: 4,
      y: 20,
      width: 6,
      height: 20,
    });
  });

  it("opens a cone symmetrically around its axis", () => {
    const [apex, left, right] = conePoints({ x: 0, y: 0 }, { x: 100, y: 0 });
    expect(apex).toEqual({ x: 0, y: 0 });
    expect(left?.y).toBeCloseTo(-(right?.y ?? 0));
    expect(Math.hypot(left?.x ?? 0, left?.y ?? 0)).toBeCloseTo(100);
  });
});
