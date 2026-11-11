import { describe, expect, it } from "vitest";
import { cornerPoint, resizeBox, rotateBox, type Box } from "./transform";

const box: Box = { x: 100, y: 100, width: 40, height: 20, rotation: 0 };

describe("resizeBox", () => {
  it("puxa o canto e deixa o canto oposto parado", () => {
    const next = resizeBox(box, "se", { x: 160, y: 130 }, false, null);
    expect(next).toMatchObject({ width: 80, height: 40, x: 120, y: 110 });
    expect(cornerPoint(next, "nw")).toEqual(cornerPoint(box, "nw"));
  });

  it("mantém a proporção quando pedido", () => {
    const next = resizeBox(box, "se", { x: 200, y: 115 }, true, null);
    expect(next.width / next.height).toBeCloseTo(2);
    expect(next.width).toBe(120);
  });

  it("encaixa no passo da grade e não fica menor que o mínimo", () => {
    expect(resizeBox(box, "se", { x: 133, y: 118 }, false, 25)).toMatchObject({
      width: 50,
      height: 25,
    });
    expect(resizeBox(box, "se", { x: 0, y: 0 }, false, null)).toMatchObject({
      width: 12,
      height: 12,
    });
  });

  it("respeita a rotação da caixa", () => {
    const turned = { ...box, rotation: 90 };
    const next = resizeBox(turned, "se", cornerPoint(turned, "se"), false, null);
    expect(next.width).toBeCloseTo(40);
    expect(next.height).toBeCloseTo(20);
    expect(next.x).toBeCloseTo(100);
  });
});

describe("rotateBox", () => {
  it("gira para onde o ponteiro aponta, em passos de 15°", () => {
    expect(rotateBox(box, { x: 200, y: 100 }, true).rotation).toBe(90);
    expect(rotateBox(box, { x: 100, y: 0 }, true).rotation).toBe(0);
    expect(rotateBox(box, { x: 100, y: 200 }, true).rotation).toBe(180);
    expect(rotateBox(box, { x: 110, y: 0 }, true).rotation).toBe(0);
  });
});
