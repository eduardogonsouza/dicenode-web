import { describe, expect, it } from "vitest";
import { cornerPoint, resizeBox, type Box } from "@/utils/tabletop/stage/transform";

const box: Box = { x: 100, y: 100, width: 40, height: 20, rotation: 0 };

describe("resizeBox", () => {
  it("puxa o canto e deixa o canto oposto parado", () => {
    const next = resizeBox(box, "se", { x: 160, y: 130 }, false, null);
    expect(next).toMatchObject({ width: 80, height: 40, x: 120, y: 110 });
    expect(cornerPoint(next, "nw")).toEqual(cornerPoint(box, "nw"));
  });
});
