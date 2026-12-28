import { describe, expect, it } from "vitest";
import type { FogStroke, SceneFog } from "@/types/tabletop";
import { isFogged, isTokenUnderFog } from "@/utils/tabletop/model/fog";

const rectangle = (id: string, mode: FogStroke["mode"], from: number, to: number): FogStroke => ({
  id,
  mode,
  shape: "rectangle",
  size: 10,
  points: [
    { x: from, y: from },
    { x: to, y: to },
  ],
});
const fogOf = (baseHidden: boolean, ...strokes: FogStroke[]): SceneFog => ({ baseHidden, strokes });

describe("névoa", () => {
  it("vale o último traço que cobre o ponto", () => {
    const fog = fogOf(false, rectangle("a", "hide", 0, 200), rectangle("b", "reveal", 50, 100));
    expect(isFogged(fog, { x: 20, y: 20 })).toBe(true);
    expect(isFogged(fog, { x: 70, y: 70 })).toBe(false);
    expect(isFogged(fog, { x: 300, y: 300 })).toBe(false);
  });

  it("o pincel cobre só a largura do traço", () => {
    const brush: FogStroke = {
      id: "p",
      mode: "reveal",
      shape: "brush",
      size: 40,
      points: [
        { x: 0, y: 100 },
        { x: 200, y: 100 },
      ],
    };
    expect(isFogged(fogOf(true, brush), { x: 100, y: 115 })).toBe(false);
    expect(isFogged(fogOf(true, brush), { x: 100, y: 125 })).toBe(true);
  });

  it("token com uma beirada de fora não está debaixo da névoa", () => {
    const fog = fogOf(false, rectangle("a", "hide", 0, 200));
    expect(isTokenUnderFog(fog, { x: 100, y: 100, size: 80 })).toBe(true);
    expect(isTokenUnderFog(fog, { x: 190, y: 100, size: 80 })).toBe(false);
  });
});
