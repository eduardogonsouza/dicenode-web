import { describe, expect, it } from "vitest";
import { pointInTemplate } from "@/utils/tabletop/stage/shapes";

describe("shapes", () => {
  it("hit-tests each template shape the way it is drawn", () => {
    const template = (shape: "circle" | "square" | "cone" | "line") => ({
      id: shape,
      shape,
      color: "#ffffff",
      size: 20,
      points: [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ] as [{ x: number; y: number }, { x: number; y: number }],
    });
    expect(pointInTemplate(template("circle"), { x: 100, y: 190 })).toBe(true);
    expect(pointInTemplate(template("circle"), { x: 180, y: 180 })).toBe(false);
    expect(pointInTemplate(template("square"), { x: 180, y: 180 })).toBe(true);
    expect(pointInTemplate(template("cone"), { x: 180, y: 120 })).toBe(true);
    expect(pointInTemplate(template("cone"), { x: 110, y: 140 })).toBe(false);
    expect(pointInTemplate(template("line"), { x: 150, y: 108 })).toBe(true);
    expect(pointInTemplate(template("line"), { x: 150, y: 115 })).toBe(false);
  });
});
