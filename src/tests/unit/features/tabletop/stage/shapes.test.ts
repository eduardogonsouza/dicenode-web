import { describe, expect, it } from "vitest";
import { pointOnTemplateBorder } from "@/utils/tabletop/stage/shapes";
import type { AreaTemplate } from "@/types/tabletop";

function sampleTemplate(
  shape: AreaTemplate["shape"],
  points: AreaTemplate["points"],
  size = 50,
): AreaTemplate {
  return {
    id: "area-1",
    shape,
    points,
    color: "#8fa9d9",
    size,
    label: "",
  };
}

describe("pointOnTemplateBorder", () => {
  it("detects the border of a circle without matching its center or far outside", () => {
    const circle = sampleTemplate("circle", [
      { x: 500, y: 400 },
      { x: 620, y: 400 },
    ]);
    expect(pointOnTemplateBorder(circle, { x: 620, y: 400 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(circle, { x: 500, y: 280 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(circle, { x: 510, y: 400 }, 14)).toBe(false);
    expect(pointOnTemplateBorder(circle, { x: 660, y: 400 }, 14)).toBe(false);
  });

  it("detects the border of a square without matching its interior", () => {
    const square = sampleTemplate("square", [
      { x: 500, y: 400 },
      { x: 600, y: 400 },
    ]);
    expect(pointOnTemplateBorder(square, { x: 600, y: 350 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(square, { x: 400, y: 500 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(square, { x: 500, y: 400 }, 14)).toBe(false);
    expect(pointOnTemplateBorder(square, { x: 640, y: 400 }, 14)).toBe(false);
  });

  it("detects the border edges of a cone without matching its interior", () => {
    const cone = sampleTemplate("cone", [
      { x: 400, y: 400 },
      { x: 600, y: 400 },
    ]);
    expect(pointOnTemplateBorder(cone, { x: 400, y: 400 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(cone, { x: 579, y: 400 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(cone, { x: 500, y: 400 }, 14)).toBe(false);
    expect(pointOnTemplateBorder(cone, { x: 650, y: 400 }, 14)).toBe(false);
  });

  it("detects the outer edge of a line without matching its center", () => {
    const line = sampleTemplate(
      "line",
      [
        { x: 400, y: 400 },
        { x: 700, y: 400 },
      ],
      60,
    );
    expect(pointOnTemplateBorder(line, { x: 550, y: 430 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(line, { x: 730, y: 400 }, 14)).toBe(true);
    expect(pointOnTemplateBorder(line, { x: 550, y: 400 }, 14)).toBe(false);
    expect(pointOnTemplateBorder(line, { x: 550, y: 470 }, 14)).toBe(false);
  });
});
