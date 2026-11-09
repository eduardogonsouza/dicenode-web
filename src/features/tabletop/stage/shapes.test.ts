import { describe, expect, it } from "vitest";
import {
  boundsOf,
  conePoints,
  distanceToSegment,
  initials,
  pointInTemplate,
  rowLabel,
} from "./shapes";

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

  it("measures the distance from a point to a door segment", () => {
    const start = { x: 0, y: 0 };
    const end = { x: 100, y: 0 };
    expect(distanceToSegment({ x: 50, y: 30 }, start, end)).toBe(30);
    expect(distanceToSegment({ x: 130, y: 40 }, start, end)).toBe(50);
  });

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
