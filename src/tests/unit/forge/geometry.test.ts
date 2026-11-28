import { describe, expect, it } from "vitest";
import { coverCrop, cropArea, PORTRAIT } from "@/utils/forge/geometry";

describe("coverCrop", () => {
  it("cobre a caixa sem sair do recorte do retrato", () => {
    const crop = coverCrop({ width: 960, height: 1560 }, { w: 420, h: 470 }, PORTRAIT);
    expect(crop.scaleX).toBe(crop.scaleY);
    expect(crop.cropX).toBeGreaterThanOrEqual(960 * 0.08);
    expect(crop.cropY + crop.height).toBeLessThanOrEqual(1560 * (1 - 0.15) + 1e-9);
    expect(crop.width * crop.scaleX).toBeCloseTo(420);
    expect(crop.height * crop.scaleY).toBeCloseTo(470);
  });

  it("sem recorte usa a imagem inteira", () => {
    const crop = coverCrop({ width: 1000, height: 500 }, { w: 500, h: 500 });
    expect(crop.height).toBe(500);
    expect(crop.cropX).toBe(250);
  });
});

describe("cropArea", () => {
  const doc = { w: 800, h: 1100 };

  it("desconta a borda", () => {
    expect(cropArea({ left: 100, top: 100, width: 502, height: 602, strokeWidth: 2 }, doc)).toEqual(
      {
        left: 100,
        top: 100,
        width: 500,
        height: 600,
      },
    );
  });

  it("recusa área pequena", () => {
    expect(cropArea({ left: 10, top: 10, width: 5, height: 300, strokeWidth: 0 }, doc)).toBeNull();
  });

  it("corta o que sai do documento", () => {
    expect(
      cropArea({ left: -50, top: 1000, width: 300, height: 400, strokeWidth: 0 }, doc),
    ).toEqual({
      left: 0,
      top: 1000,
      width: 250,
      height: 100,
    });
  });
});
