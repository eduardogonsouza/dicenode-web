import { describe, expect, it } from "vitest";
import { FIRST_LIGHTS, lightTrail, type Spot } from "@/utils/landing/lantern";

const last = FIRST_LIGHTS.at(-1)!;

describe("lightTrail", () => {
  it("só acende um ponto novo quando o token anda mais de 26 unidades", () => {
    expect(lightTrail(FIRST_LIGHTS, { x: last.x + 10, y: last.y })).toEqual(FIRST_LIGHTS);
    expect(lightTrail(FIRST_LIGHTS, { x: last.x + 30, y: last.y })).toHaveLength(
      FIRST_LIGHTS.length + 1,
    );
  });

  it("para em 200 pontos, guarda os iniciais e apaga o mais antigo do rastro", () => {
    let spots: Spot[] = [...FIRST_LIGHTS];
    for (let step = 0; step < 250; step += 1) {
      spots = lightTrail(spots, { x: step * 30, y: 900 });
    }
    expect(spots).toHaveLength(200);
    expect(spots.slice(0, FIRST_LIGHTS.length)).toEqual(FIRST_LIGHTS);
    expect(spots.at(-1)).toEqual({ x: 249 * 30, y: 900 });
    expect(spots[FIRST_LIGHTS.length]!.x).toBe(53 * 30);
  });
});
