import { describe, expect, it } from "vitest";
import { wheelPixels } from "@/utils/wheel";

describe("wheelPixels", () => {
  it("keeps pixel deltas unchanged in deltaMode 0", () => {
    expect(wheelPixels({ deltaX: 12, deltaY: -100, deltaMode: 0 })).toEqual({ x: 12, y: -100 });
  });

  it("scales Firefox line deltas in deltaMode 1", () => {
    expect(wheelPixels({ deltaX: -2, deltaY: 3, deltaMode: 1 })).toEqual({ x: -80, y: 120 });
  });

  it("scales page deltas in deltaMode 2 using the page height", () => {
    expect(wheelPixels({ deltaX: 0, deltaY: 1, deltaMode: 2 }, 900)).toEqual({ x: 0, y: 900 });
  });
});
