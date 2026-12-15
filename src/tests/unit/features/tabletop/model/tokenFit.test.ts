import { describe, expect, it } from "vitest";
import { fitSilhouette, measureSilhouette } from "@/hooks/tabletop/useTokenFit";

describe("Enquadramento automático", () => {
  it("centraliza o conteúdo sem as margens transparentes", () => {
    const pixels = new Uint8ClampedArray(4 * 4 * 4);
    pixels[3] = 255;
    pixels[19] = 255;
    const shape = measureSilhouette(pixels, 4, 4, 1);
    expect(fitSilhouette(shape, false, 1)).toEqual({ zoom: 2, x: 0.75, y: 0.5 });
  });

  it.each([0.4, 1, 2.5])("preserva os extremos na moldura circular com aspecto %s", (aspect) => {
    const shape = measureSilhouette(new Uint8ClampedArray(16).fill(255), 2, 2, aspect);
    const fit = fitSilhouette(shape, true, 1);
    expect(fit.zoom * Math.hypot(Math.min(1, aspect), Math.min(1, 1 / aspect))).toBeCloseTo(0.94);
  });

  it("mantém o encaixe básico quando a imagem não tem pixels visíveis", () => {
    const shape = measureSilhouette(new Uint8ClampedArray(4), 1, 1, 1);
    expect(fitSilhouette(shape, true, 1)).toEqual({ zoom: 1, x: 0, y: 0 });
  });
});
