import { describe, expect, it } from "vitest";
import { FORGE_TEMPLATES } from "@/utils/forge/templates";
import { FORGE_IMAGES } from "@/utils/forge/credits";

describe("FORGE_TEMPLATES", () => {
  it("tem os 21 modelos do protótipo", () => {
    expect(FORGE_TEMPLATES.length).toBe(21);
  });

  it("tem ids únicos", () => {
    const ids = FORGE_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("só usa imagens com crédito", () => {
    for (const template of FORGE_TEMPLATES) {
      for (const layer of template.layers) {
        if ("image" in layer) expect(Object.hasOwn(FORGE_IMAGES, layer.image)).toBe(true);
      }
    }
  });

  it("tem tamanho dentro do limite do documento", () => {
    for (const template of FORGE_TEMPLATES) {
      expect(template.w).toBeGreaterThanOrEqual(1);
      expect(template.w).toBeLessThanOrEqual(2400);
      expect(template.h).toBeGreaterThanOrEqual(1);
      expect(template.h).toBeLessThanOrEqual(2400);
    }
  });

  it("tem ao menos um texto em cada modelo", () => {
    for (const template of FORGE_TEMPLATES) {
      expect(template.layers.some((layer) => "text" in layer)).toBe(true);
    }
  });
});
