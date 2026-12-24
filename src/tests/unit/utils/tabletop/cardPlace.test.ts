import { describe, expect, it } from "vitest";
import { cardPlace } from "@/utils/tabletop/stage/cardPlace";

const area = { left: 100, top: 60, right: 1100, bottom: 760 };
const card = { width: 300, height: 320 };
const token = (x: number, y: number) => ({ x, y, width: 50, height: 50 });

describe("cardPlace", () => {
  it("fica à direita do token quando cabe", () => {
    expect(cardPlace(token(500, 400), card, area)).toEqual({ left: 566, top: 265 });
  });

  it("vai para a esquerda quando a direita não cabe", () => {
    expect(cardPlace(token(900, 400), card, area).left).toBe(584);
  });

  it("encosta na borda quando nenhum lado cabe", () => {
    const narrow = { ...area, right: 500 };
    expect(cardPlace(token(250, 400), card, narrow).left).toBe(200);
  });

  it("não passa do pé nem do topo da área", () => {
    expect(cardPlace(token(500, 740), card, area).top).toBe(440);
    expect(cardPlace(token(500, 0), card, area).top).toBe(60);
  });
});
